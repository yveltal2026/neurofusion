// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EntrarScreen } from "./entrar-screen";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(async () => ({})),
  signUp: vi.fn(async () => ({})),
  resendConfirmation: vi.fn(async () => ({
    ok: true,
    message: "Reenviamos el correo de confirmación. Revisa tu bandeja de entrada y tu carpeta de spam.",
  })),
  requestPasswordReset: vi.fn(async () => ({
    message: "Si hay una cuenta con ese correo, te enviamos un enlace.",
  })),
}));

vi.mock("@/lib/auth/actions", () => mocks);

describe("EntrarScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("muestra la pantalla principal de acceso sin menú inferior, sin sección de alumno y sin Google", () => {
    render(<EntrarScreen />);

    expect(screen.getByAltText("Aesteros")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeTruthy();
    expect(screen.getByLabelText("Correo institucional o de trabajo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continuar" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Crear nuevo usuario" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" })).toBeTruthy();

    expect(screen.getByTestId("heatmap-hotspot")).toBeTruthy();
    expect(screen.getByTestId("heatmap-trail")).toBeTruthy();

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByText(/código de grupo/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /Google/i })).toBeNull();
  });

  it("permite alternar al formulario para generar un nuevo usuario con perfil de audiencia y demo", async () => {
    const user = userEvent.setup();
    render(<EntrarScreen />);

    await user.click(screen.getByRole("button", { name: "Crear nuevo usuario" }));

    expect(screen.getByRole("heading", { name: "Crear cuenta" })).toBeTruthy();
    expect(screen.getByLabelText("Nombre completo")).toBeTruthy();
    const audienceSelect = screen.getByLabelText("¿Qué perfil te describe mejor?") as HTMLSelectElement;
    expect(audienceSelect.required).toBe(true);
    expect(screen.getByLabelText("Empresa, agencia o institución (opcional)")).toBeTruthy();
    expect(screen.getByLabelText("Correo institucional o de trabajo")).toBeTruthy();
    expect(screen.getByLabelText("Contraseña")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Crear cuenta DEMO" })).toBeTruthy();

    await user.selectOptions(audienceSelect, "other");
    expect(screen.getByLabelText("Cuéntanos cuál es tu perfil (opcional)")).toBeTruthy();
  });

  it("avanza al paso de contraseña al ingresar un correo válido", async () => {
    const user = userEvent.setup();
    render(<EntrarScreen />);

    await user.type(
      screen.getByLabelText("Correo institucional o de trabajo"),
      "ana@aesteros.com",
    );
    await user.click(screen.getByRole("button", { name: "Continuar" }));

    expect(screen.getByText("ana@aesteros.com")).toBeTruthy();
    expect(screen.getByLabelText("Contraseña")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Entrar" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" })).toBeTruthy();
  });

  it("permite abrir el formulario para restablecer la contraseña y volver a entrar", async () => {
    const user = userEvent.setup();
    render(<EntrarScreen />);

    await user.click(screen.getByRole("button", { name: "¿Olvidaste tu contraseña?" }));

    expect(screen.getByRole("heading", { name: "Restablecer contraseña" })).toBeTruthy();
    expect(screen.getByLabelText("Correo institucional o de trabajo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enviar enlace de recuperación" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Volver a entrar" }));
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeTruthy();
  });

  it("muestra el aviso cuando la contraseña se actualizó correctamente", () => {
    render(<EntrarScreen resetOk />);

    expect(
      screen.getByText("Tu contraseña se actualizó correctamente. Ya puedes iniciar sesión."),
    ).toBeTruthy();
  });

  it("muestra el botón para reenviar confirmación tras registrar una cuenta y llama a resendConfirmation", async () => {
    mocks.signUp.mockResolvedValueOnce({
      ok: true,
      message: "Te enviamos un correo para confirmar tu cuenta. Ábrelo y vuelve a iniciar sesión.",
    });
    const user = userEvent.setup();
    render(<EntrarScreen initialMode="signup" />);

    await user.selectOptions(screen.getByLabelText("¿Qué perfil te describe mejor?"), "researcher");
    await user.type(screen.getByLabelText("Correo institucional o de trabajo"), "cristian@aesteros.com");
    await user.type(screen.getByLabelText("Contraseña"), "Password123!");
    await user.click(screen.getByRole("button", { name: "Crear cuenta DEMO" }));

    expect(
      await screen.findByText(
        "Te enviamos un correo para confirmar tu cuenta. Ábrelo y vuelve a iniciar sesión.",
      ),
    ).toBeTruthy();

    const resendBtn = screen.getByRole("button", { name: "Reenviar confirmación" });
    await user.click(resendBtn);

    expect(
      await screen.findByText(
        "Reenviamos el correo de confirmación. Revisa tu bandeja de entrada y tu carpeta de spam.",
      ),
    ).toBeTruthy();
    expect(mocks.resendConfirmation).toHaveBeenCalledTimes(1);
  });

  it("muestra un mensaje claro cuando Supabase redirige con #error_code=otp_expired", async () => {
    window.location.hash =
      "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired";
    render(<EntrarScreen />);

    expect(
      await screen.findByText("El enlace de tu correo ya venció o fue usado. Solicita uno nuevo."),
    ).toBeTruthy();
    expect(window.location.hash).toBe("");
  });
});
