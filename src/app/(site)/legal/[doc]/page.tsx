import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Footer } from "@/components/site/Footer";
import { getBusiness, known } from "@/lib/server/business";
import { DELIVERY_FEE } from "@/lib/shop";

export const revalidate = 60;
const UPDATED = "2 de diciembre de 2026";
const TITLES: Record<string, string> = {
  "aviso-legal": "Aviso legal",
  privacidad: "Política de privacidad",
  cookies: "Política de cookies",
  condiciones: "Condiciones de compra",
};

export function generateStaticParams() {
  return Object.keys(TITLES).map((doc) => ({ doc }));
}
export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const { doc } = await params;
  return { title: TITLES[doc] ?? "Legal", alternates: { canonical: `/legal/${doc}` } };
}

export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  if (!TITLES[doc]) notFound();
  const b = await getBusiness();
  const titular = known(b.legalName) ?? b.name;
  const nif = known(b.nif);
  const phone = known(b.phone);
  const email = known(b.email);
  const cp = known(b.postalCode);
  const dir = `${b.address}, ${cp ? cp + " " : ""}${b.city} (Pontevedra)`;
  const contacto = (
    <>
      {email && (
        <>
          <a href={`mailto:${email}`}>{email}</a>
          {phone ? ", " : ""}
        </>
      )}
      {phone && <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>}
      {!email && !phone && "nuestro Instagram @" + b.instagram}
    </>
  );
  const Titular = () => (
    <ul>
      <li>
        <b>Titular:</b> {titular}
        {titular !== b.name ? ` (nombre comercial: ${b.name})` : ""}
      </li>
      {nif && (
        <li>
          <b>NIF:</b> {nif}
        </li>
      )}
      <li>
        <b>Domicilio:</b> {dir}
      </li>
      {phone && (
        <li>
          <b>Teléfono:</b> {phone}
        </li>
      )}
      {email && (
        <li>
          <b>Email:</b> {email}
        </li>
      )}
    </ul>
  );

  return (
    <main>
      <section className="legal wrap">
        <p className="eyebrow">Legal</p>
        <h1 className="sec-title">{TITLES[doc]}</h1>
        <p className="muted">Última actualización: {UPDATED}</p>
        <nav className="legal-nav" aria-label="Textos legales">
          {Object.entries(TITLES).map(([k, t]) => (
            <Link key={k} href={`/legal/${k}`} className={k === doc ? "on" : ""}>
              {t}
            </Link>
          ))}
        </nav>

        <article className="legal-body">
          {doc === "aviso-legal" && (
            <>
              <h2>Quién está detrás de esta web</h2>
              <p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información (LSSI-CE), te informamos de los datos del titular de omillorebelde.com:</p>
              <Titular />
              <h2>Qué puedes hacer aquí</h2>
              <p>Esta web sirve para ver nuestra carta de tartas, pan y empanadas, y para encargar y pagar tu pedido para recogerlo en la tienda o recibirlo en tu casa en Vigo. Usarla implica aceptar este aviso legal.</p>
              <h2>Propiedad intelectual</h2>
              <p>El nombre, el logotipo, los textos, las fotografías y el diseño de la web pertenecen a {titular} o se usan con permiso. No pueden copiarse ni reutilizarse con fines comerciales sin autorización por escrito.</p>
              <h2>Responsabilidad</h2>
              <p>Trabajamos para que la información (productos, precios, alérgenos y disponibilidad) sea correcta y esté al día. Si detectas un error, escríbenos y lo corregimos. No nos hacemos responsables de los fallos técnicos ajenos a nosotros ni del contenido de las webs externas que enlazamos (Instagram, Google Maps, Stripe).</p>
              <h2>Ley aplicable</h2>
              <p>Esta web se rige por la legislación española. Si compras como consumidor, cualquier conflicto se resolverá ante los juzgados de tu domicilio.</p>
            </>
          )}

          {doc === "privacidad" && (
            <>
              <p>Te contamos, sin letra pequeña, qué datos tuyos usamos, para qué y qué puedes hacer con ellos. Cumplimos el Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).</p>
              <h2>1. Responsable de tus datos</h2>
              <Titular />
              <h2>2. Qué datos recogemos</h2>
              <ul>
                <li><b>Al hacer un pedido:</b> nombre, teléfono, email (si nos lo das), fecha de recogida o entrega, dirección de entrega si eliges domicilio, el texto que quieres en la tarta y las notas o alergias que nos indiques.</li>
                <li><b>Al pagar:</b> el pago lo procesa Stripe. Nosotros <b>nunca vemos ni guardamos el número de tu tarjeta</b>; solo recibimos la confirmación de que el pago se ha hecho y su importe.</li>
                <li><b>Al navegar:</b> datos técnicos mínimos (dirección IP, tipo de dispositivo) que el servidor necesita para mostrarte la web. No usamos cookies de publicidad (ver <Link href="/legal/cookies">Política de cookies</Link>).</li>
              </ul>
              <p>Si nos indicas una alergia, la usamos únicamente para preparar tu pedido con seguridad.</p>
              <h2>3. Para qué los usamos y con qué base legal</h2>
              <ul>
                <li><b>Preparar, cobrar y entregar tu pedido</b>, y avisarte si hay cualquier cambio. Base legal: la ejecución del contrato de compra (art. 6.1.b RGPD).</li>
                <li><b>Emitir facturas y llevar la contabilidad.</b> Base legal: obligación legal (art. 6.1.c RGPD).</li>
                <li><b>Responder a tus consultas.</b> Base legal: tu propia petición (art. 6.1.b) y nuestro interés legítimo en atenderte (art. 6.1.f).</li>
                <li><b>Contar las visitas a la web</b> (cuántas personas entran, desde qué ciudad aproximada, desde dónde llegan y qué páginas ven), para saber si la web funciona. Lo hacemos sin cookies y sin guardar tu IP: solo una huella irreversible que cambia cada día. Base legal: nuestro interés legítimo (art. 6.1.f RGPD).</li>
                <li><b>Medir nuestros anuncios en Instagram y Facebook.</b> Nuestro servidor avisa a Meta de las visitas a la web y de los pedidos pagados (página vista, producto, importe, dirección IP, navegador y, si compras, tu email y teléfono cifrados de forma irreversible), para saber qué anuncios funcionan. No guardamos nada en tu navegador para esto. Base legal: nuestro interés legítimo en medir la publicidad del negocio (art. 6.1.f RGPD). Puedes oponerte cuando quieras escribiéndonos a {contacto} y dejaremos de enviar tus datos.</li>
              </ul>
              <p>No te enviamos publicidad por email ni por teléfono, ni tomamos decisiones automatizadas sobre ti.</p>
              <h2>4. Cuánto tiempo los guardamos</h2>
              <ul>
                <li>Datos de pedidos y facturas: <b>6 años</b>, el plazo que exige el Código de Comercio (y 4 años a efectos fiscales).</li>
                <li>Consultas sin compra: hasta resolverlas y, como máximo, 1 año.</li>
                <li>Cookies: lo indicado en la Política de cookies.</li>
              </ul>
              <h2>5. Con quién los compartimos</h2>
              <p>No vendemos tus datos a nadie. Solo acceden a ellos los proveedores que necesitamos para que la tienda funcione, con contrato de encargo de tratamiento:</p>
              <ul>
                <li><b>Stripe Payments Europe, Ltd.</b> (Irlanda): cobro con tarjeta.</li>
                <li><b>Google Ireland Ltd.</b> (Firebase / Google Cloud): base de datos donde se guardan los pedidos.</li>
                <li><b>Vercel Inc.</b> (EE. UU.): alojamiento de la web.</li>
                <li><b>Resend (Plus Five Five, Inc.)</b> (EE. UU.): envío del email de confirmación del pedido.</li>
                <li><b>Meta Platforms Ireland Ltd.</b> (Irlanda): medición de anuncios de servidor a servidor, sin cookies.</li>
                <li>Administraciones públicas, bancos y gestoría, cuando la ley lo exige.</li>
              </ul>
              <p>Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo (Estados Unidos). En ese caso lo hacen con las garantías previstas por el RGPD: el Marco de Privacidad de Datos UE-EE. UU. o las cláusulas contractuales tipo de la Comisión Europea.</p>
              <h2>6. Tus derechos</h2>
              <p>Puedes pedirnos en cualquier momento <b>acceder</b> a tus datos, <b>corregirlos</b>, <b>borrarlos</b>, <b>limitar</b> u <b>oponerte</b> a su uso, y la <b>portabilidad</b>. Escríbenos a {contacto} indicando qué derecho quieres ejercer; te respondemos en un máximo de un mes. Podemos pedirte que acredites tu identidad.</p>
              <p>Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noreferrer">www.aepd.es</a>).</p>
              <h2>7. Seguridad</h2>
              <p>La web funciona siempre con conexión cifrada (https). El acceso a los pedidos está restringido con contraseña al personal de {b.name}.</p>
              <h2>8. Menores</h2>
              <p>La compra online está pensada para mayores de 18 años. No recogemos datos de menores de 14 años a sabiendas.</p>
              <h2>9. Cambios</h2>
              <p>Si cambiamos esta política, publicaremos aquí la nueva versión con su fecha.</p>
            </>
          )}

          {doc === "cookies" && (
            <>
              <h2>Qué son</h2>
              <p>Las cookies son pequeños archivos que una web guarda en tu navegador para recordar cosas: por ejemplo, qué llevas en el carrito.</p>
              <h2>Cuáles usamos</h2>
              <ul>
                <li><b>Necesarias (siempre activas, no requieren consentimiento):</b> guardan tu carrito en el propio navegador (y, si eres del personal, una marca para no contar tus visitas), y mantienen la sesión del personal en el panel de gestión. Durante el pago, Stripe usa las suyas para prevenir el fraude.</li>
                <li><b>Publicidad:</b> ninguna. No cargamos el píxel de Meta ni ninguna cookie de publicidad o analítica de terceros. Para medir nuestros anuncios, nuestro servidor avisa directamente a Meta, sin guardar nada en tu navegador (ver <Link href="/legal/privacidad">Política de privacidad</Link>).</li>
              </ul>
              <p>No usamos cookies de analítica de terceros ni vendemos datos de navegación.</p>
              <h2>Por qué no te preguntamos</h2>
              <p>Solo usamos las cookies necesarias para que la web funcione, que no requieren consentimiento. Aun así, puedes bloquearlas o borrarlas desde los ajustes de Chrome, Safari, Firefox o Edge.</p>
              <p>Más información sobre tus datos en la <Link href="/legal/privacidad">Política de privacidad</Link>.</p>
            </>
          )}

          {doc === "condiciones" && (
            <>
              <h2>1. Quién vende</h2>
              <Titular />
              <h2>2. Cómo se hace un pedido</h2>
              <p>Eliges el producto, el tamaño y la fecha, nos das tus datos de contacto y pagas con tarjeta. Al terminar ves la página de confirmación y, si nos diste tu email, recibes un correo con el resumen. El contrato se formaliza en castellano.</p>
              <h2>3. Precios y pago</h2>
              <p>Todos los precios están en euros e <b>incluyen el IVA</b>. El precio que ves es el que pagas; lo único que puede sumarse es el envío a domicilio si lo eliges. El pago se hace con tarjeta a través de Stripe, con conexión cifrada.</p>
              <h2>4. Plazo: 48 horas</h2>
              <p>Hacemos cada pedido a mano y por encargo. Por eso necesitamos al menos <b>48 horas</b> entre el pedido y la fecha de recogida o entrega. Si por causa de fuerza mayor no pudiéramos tenerlo para esa fecha, te avisaremos y podrás elegir otra fecha o la devolución íntegra.</p>
              <h2>5. Recogida y entrega a domicilio</h2>
              <ul>
                <li><b>Recogida en tienda:</b> gratis, en {dir}.</li>
                <li><b>A domicilio:</b> solo dentro de Vigo, con un coste fijo de <b>{DELIVERY_FEE} €</b> que se suma al total antes de pagar. Te llamamos para confirmar la hora. Si no hay nadie en la dirección a la hora acordada, el pedido volverá a la tienda para que lo recojas.</li>
              </ul>
              <h2>6. Cambios, cancelaciones y desistimiento</h2>
              <p>Nuestros productos son alimentos frescos hechos por encargo y, a menudo, personalizados. Por eso <b>no se aplica el derecho de desistimiento de 14 días</b> (art. 103 c) y d) de la Ley General para la Defensa de los Consumidores y Usuarios).</p>
              <p>Aun así, si necesitas cambiar o cancelar tu pedido, escríbenos cuanto antes a {contacto}: mientras no hayamos empezado a prepararlo, buscaremos una solución contigo.</p>
              <h2>7. Si algo no está bien</h2>
              <p>Si el producto no es el que pediste o llega en mal estado, avísanos el mismo día de la recogida o entrega, a ser posible con una foto. Lo repondremos o te devolveremos el dinero por el mismo medio de pago. Conservas todos los derechos de la garantía legal de conformidad.</p>
              <h2>8. Alérgenos</h2>
              <p>Elaboramos en un obrador donde se trabaja con gluten, huevo, leche, frutos secos y otros alérgenos, por lo que <b>no podemos garantizar la ausencia de trazas</b>. Si tienes una alergia o intolerancia, indícalo en las notas del pedido o consúltanos antes de comprar.</p>
              <h2>9. Reclamaciones</h2>
              <p>Tenemos hojas de reclamaciones a tu disposición en la tienda. También puedes escribirnos a {contacto}. Estas condiciones se rigen por la ley española y, como consumidor, puedes acudir a los juzgados de tu domicilio.</p>
            </>
          )}
        </article>
      </section>
      <Footer />
    </main>
  );
}
