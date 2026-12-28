import Link from "next/link";

export const metadata = { title: "Privacidad · LearnReact" };

export default function PrivacidadPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-5 text-sm leading-relaxed">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Privacidad</h1>
      <p className="text-muted">
        LearnReact es un proyecto personal de aprendizaje. Esto es, sin rodeos, lo que se guarda
        sobre ti.
      </p>

      <h2 className="text-lg font-semibold">Qué datos se guardan</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Cuenta:</strong> al entrar con GitHub se guardan tu nombre, tu email verificado,
          tu avatar y el identificador de tu cuenta de GitHub. Las credenciales de acceso de la
          cuenta vinculada (tokens de GitHub) se almacenan en la base de datos para gestionar el
          inicio de sesión.
        </li>
        <li>
          <strong>Sesión:</strong> cada sesión guarda su fecha, su caducidad, tu{" "}
          <strong>dirección IP</strong> y tu <strong>user-agent</strong> (navegador y sistema), que
          sirven para detectar usos anómalos. Se eliminan al cerrar sesión o borrar la cuenta.
        </li>
        <li>
          <strong>Progreso:</strong> respuestas a las preguntas (opción elegida, si acertaste y si
          dijiste estar seguro), diagnósticos, estado de cada concepto, lecciones completadas,
          ejercicios aprobados y tu marcador de lectura.
        </li>
        <li>
          <strong>Cookie de sesión:</strong> una cookie técnica necesaria para mantenerte conectado.
          No usamos cookies de publicidad ni analítica propia.
        </li>
      </ul>

      <h2 className="text-lg font-semibold">Qué no se guarda</h2>
      <p>
        El código que escribes en los ejercicios se ejecuta en tu navegador y no se envía ni se
        guarda en el servidor.
      </p>

      <h2 className="text-lg font-semibold">Terceros</h2>
      <p>
        El inicio de sesión lo gestiona GitHub. La web se aloja en un proveedor de hosting y de base
        de datos, que tratan los datos anteriores por nuestra cuenta; los vídeos de las lecciones se
        cargan desde YouTube, que puede recibir datos técnicos (como tu IP) cuando los reproduces.
      </p>

      <h2 className="text-lg font-semibold">Tus derechos</h2>
      <p>
        Puedes borrar tu cuenta y todos tus datos en cualquier momento desde{" "}
        <Link href="/cuenta" className="underline underline-offset-4">
          Mi cuenta
        </Link>
        . El borrado es inmediato y permanente. No se conservan copias de tu progreso salvo las
        copias de seguridad del proveedor de base de datos, que caducan según su política.
      </p>
      <p className="text-muted">Esta página puede cambiar si cambia lo que se guarda.</p>
    </article>
  );
}
