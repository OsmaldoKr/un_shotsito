import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown, ArrowUp, Check, CopyPlus, Dices, Eye, Flame, Heart,
  Layers3, LayoutGrid, LogOut, Monitor, Moon, Music2, Pencil,
  Plus, Search, Sun, Trash2, X, Zap,
} from "lucide-react";

import { db, guardar, incompleto, leer } from "./catalogo";
import type {
  Accion, Catalogo, Categoria, Consigna, Datos, Tipo,
} from "./catalogo";
import "./style.css";

const GENERAL = "general";

const iconos: Record<string, typeof Sun> = {
  "Shots ligeros": Sun,
  "Shots picantes": Zap,
  "Shots nocturnos": Moon,
  "Shots calientes": Flame,
  "Shots en pareja": Heart,
  "Shots de bar": Music2,
  "Shots para confesar": Layers3,
};

const etiquetas: Record<Tipo, { singular: string; plural: string }> = {
  reto: { singular: "reto", plural: "Retos" },
  castigo: { singular: "castigo", plural: "Castigos" },
  especial: { singular: "reto especial", plural: "Retos especiales" },
};

type Estado = "todos" | "activos" | "inactivos";

type Editor =
  | { clase: "categoria" | "borrar_categoria"; obj: Categoria }
  | { clase: "consigna" | "borrar_consigna"; obj: Consigna };

type GuardarCambio = (accion: Accion, datos: Datos) => Promise<void>;

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es").trim();
}

function cantidad(n: number, singular: string) {
  return `${n} ${singular}${n === 1 ? "" : "s"}`;
}

function mensajeError(error: unknown) {
  if (typeof error === "object" && error !== null) {
    if ("code" in error && error.code === "23505") {
      return "Ya existe un registro con esos datos.";
    }
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
  }
  return "No se pudo completar la operación.";
}

function vistaPrevia(texto: string) {
  let indice = 0;
  return texto.replace(/\bname\b/gi, () => indice++ % 2 ? "Luis" : "Ana")
    .replaceAll("{jugador}", "Ana")
    .replaceAll("{otroJugador}", "Luis");
}

function Marca() {
  return <strong className="marca"><Dices /> UnShotsito<span>.</span></strong>;
}

function Modal({ titulo, cerrar, busy, children }: {
  titulo: string;
  cerrar: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby="titulo-editor" onCancel={(evento) => {
      evento.preventDefault();
      if (!busy) cerrar();
    }}>
      <header className="fila">
        <h2 id="titulo-editor">{titulo}</h2>
        <button type="button" aria-label="Cerrar" disabled={busy} onClick={cerrar}>
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

function Formulario({ editor, catalogo, busy, error, guardarCambio, cerrar }: {
  editor: Editor;
  catalogo: Catalogo;
  busy: boolean;
  error: string;
  guardarCambio: GuardarCambio;
  cerrar: () => void;
}) {
  const obj = editor.obj;
  const esCategoria = "nombre" in obj;
  const borrar = editor.clase.startsWith("borrar");
  const [texto, setTexto] = useState(esCategoria ? obj.nombre : obj.texto);
  const [activo, setActivo] = useState(obj.activo);
  const [destino, setDestino] = useState(esCategoria ? "" : obj.categoria);
  const [turnos, setTurnos] = useState(String(esCategoria ? 3 : obj.turnos ?? 3));
  const textarea = useRef<HTMLTextAreaElement>(null);
  const registros = esCategoria ? catalogo.categorias : catalogo.consignas;
  const existe = registros.some((item) => item.id === obj.id);
  const nombre = esCategoria ? "categoría" : etiquetas[obj.tipo].singular;
  const titulo = `${borrar ? "Eliminar" : existe ? "Editar" : "Agregar"} ${nombre}`;
  const vinculadas = catalogo.consignas.filter((item) => item.categoria === obj.id);

  function insertar(token: string) {
    const campo = textarea.current;
    if (!campo) return;
    const inicio = campo.selectionStart;
    const siguiente = texto.slice(0, inicio) + token + texto.slice(campo.selectionEnd);
    if (siguiente.length > 600) return;
    setTexto(siguiente);
    requestAnimationFrame(() => {
      campo.focus();
      campo.setSelectionRange(inicio + token.length, inicio + token.length);
    });
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (busy) return;
    if (borrar) {
      void guardarCambio(editor.clase, { id: obj.id });
    } else if (texto.trim()) {
      void guardarCambio(editor.clase, esCategoria
        ? { ...obj, nombre: texto.trim(), activo }
        : {
            ...obj, texto: texto.trim(), categoria: destino, activo,
            turnos: obj.tipo === "especial" ? Number(turnos) : null,
          });
    }
  }

  return (
    <Modal titulo={titulo} busy={busy} cerrar={cerrar}>
      <form onSubmit={enviar}>
        {borrar ? (
          <p>
            Se eliminará «{texto}».
            {esCategoria && ` También se eliminarán las consignas vinculadas (${vinculadas.length}).`}
            {" "}Esta acción es definitiva.
          </p>
        ) : (
          <fieldset disabled={busy}>
            {esCategoria ? (
              <label>Nombre de la categoría
                <input autoFocus required maxLength={60} value={texto}
                  onChange={(e) => setTexto(e.target.value)} />
              </label>
            ) : (
              <>
                {obj.tipo === "especial" ? (
                  <label>Duración en turnos
                    <input type="number" required min={1} step={1} value={turnos}
                      onChange={(e) => setTurnos(e.target.value)} />
                  </label>
                ) : (
                  <label>Categoría
                    <select value={destino} onChange={(e) => setDestino(e.target.value)}>
                      {obj.tipo === "castigo" && <option value={GENERAL}>General</option>}
                      {catalogo.categorias.map((cat) =>
                        <option key={cat.id} value={cat.id}>{cat.nombre}</option>
                      )}
                    </select>
                  </label>
                )}
                <label>Texto de la consigna
                  <textarea autoFocus required ref={textarea} rows={4}
                    maxLength={600} value={texto}
                    onChange={(e) => setTexto(e.target.value)} />
                </label>
                <div className="acciones">
                  {[
                    ["Nombre aleatorio", "name"],
                    ["Jugador actual", "{jugador}"],
                    ["Otro jugador", "{otroJugador}"],
                  ].map(([label, token]) => (
                    <button key={token} type="button" onClick={() => insertar(token)}>
                      <CopyPlus size={14} /> {label}
                    </button>
                  ))}
                </div>
                <div className="previa">
                  <small><Eye size={15} /> Vista previa</small>
                  <p>{vistaPrevia(texto) || "La consigna aparecerá aquí."}</p>
                </div>
              </>
            )}
            <label className="check">
              <input type="checkbox" checked={activo}
                onChange={(e) => setActivo(e.target.checked)} />
              {esCategoria ? "Categoría activa" : "Consigna activa"}
            </label>
          </fieldset>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <footer className="acciones">
          <button type="button" disabled={busy} onClick={cerrar}>Cancelar</button>
          <button className={borrar ? "peligro" : "primario"}
            disabled={busy || (!borrar && !texto.trim())}>
            {busy ? "Guardando…" : borrar ? "Eliminar" : "Guardar"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}

function Panel({ catalogo, actualizar, salir }: {
  catalogo: Catalogo;
  actualizar: (catalogo: Catalogo) => void;
  salir?: () => Promise<void>;
}) {
  const { categorias, consignas } = catalogo;
  const [id, setId] = useState(categorias[0]?.id ?? GENERAL);
  const [pestana, setPestana] = useState<Tipo>("reto");
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<Estado>("todos");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [busy, setBusy] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const guardando = useRef(false);

  const categoria = id === GENERAL ? undefined :
    categorias.find((item) => item.id === id) ?? categorias[0];
  const seleccion = categoria?.id ?? GENERAL;
  const general = seleccion === GENERAL;
  const tipos: Tipo[] = general ? ["especial", "castigo"] : ["reto", "castigo"];
  const tipo = tipos.includes(pestana) ? pestana : tipos[0];
  const indice = categorias.findIndex((item) => item.id === categoria?.id);
  const contenidos = consignas.filter((item) => item.categoria === seleccion);
  const lista = contenidos.filter((item) => item.tipo === tipo);
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  const filtradas = lista.filter((item) => {
    const texto = normalizar(item.texto);
    return palabras.every((palabra) => texto.includes(palabra)) &&
      (estado === "todos" || item.activo === (estado === "activos"));
  });

  function limpiar() {
    setBusqueda("");
    setEstado("todos");
  }

  function seleccionar(valor: string) {
    setId(valor);
    setPestana(valor === GENERAL ? "especial" : "reto");
    limpiar();
    setMensaje("");
    setError("");
  }

  function abrir(valor: Editor) {
    setError("");
    setMensaje("");
    setEditor(valor);
  }

  async function guardarCambio(accion: Accion, datos: Datos) {
    if (guardando.current) return;
    guardando.current = true;
    setBusy(true);
    setError("");
    setMensaje("");
    try {
      const siguiente = await guardar(catalogo.revision, accion, datos);
      actualizar(siguiente);
      if (accion === "categoria") seleccionar(datos.id);
      if (accion === "borrar_categoria") seleccionar(siguiente.categorias[0]?.id ?? GENERAL);
      setEditor(null);
      setMensaje(db ? "Cambios guardados en el catálogo." : "Cambios guardados en este navegador.");
    } catch (e) {
      if (typeof e === "object" && e !== null && "code" in e && e.code === "40001") {
        try {
          actualizar(await leer());
          setEditor(null);
          setError("Otra persona actualizó el catálogo. Revisá los cambios y volvé a intentarlo.");
        } catch (lectura) {
          setError(`No se pudo actualizar el catálogo. ${mensajeError(lectura)}`);
        }
      } else {
        setError(mensajeError(e));
      }
    } finally {
      guardando.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <nav className="barra">
        <div className="wrap fila">
          <Marca />
          <div className="acciones">
            <span className="conexion"><Monitor size={15} /> {db ? "Panel conectado" : "Demo local"}</span>
            {salir && <button onClick={() => void salir().catch((e) => setError(mensajeError(e)))}>
              <LogOut size={15} /> Salir
            </button>}
          </div>
        </div>
      </nav>

      <main className="wrap">
        <h1>Catálogo de juego</h1>
        <div className="layout">
          <aside className="panel lateral">
            <h2><LayoutGrid size={18} /> Categorías <small>({categorias.length})</small></h2>
            <button className="ancho" onClick={() => abrir({
              clase: "categoria",
              obj: { id: crypto.randomUUID(), nombre: "", activo: true, orden: 0 },
            })}>
              <Plus size={16} /> Nueva categoría
            </button>
            <div className="categorias">
              {categorias.map((cat) => {
                const Icono = iconos[cat.nombre] ?? Layers3;
                return (
                  <button key={cat.id} aria-pressed={seleccion === cat.id}
                    onClick={() => seleccionar(cat.id)}>
                    <Icono size={17} />
                    <span>{cat.nombre}</span>
                    {!cat.activo && <small>Inactiva</small>}
                  </button>
                );
              })}
              <button aria-pressed={general} onClick={() => seleccionar(GENERAL)}>
                <Layers3 size={17} /> Retos Especiales
              </button>
            </div>
            <select className="selector-movil" aria-label="Seleccionar categoría"
              value={seleccion} onChange={(e) => seleccionar(e.target.value)}>
              {categorias.map((cat) => <option key={cat.id} value={cat.id}>
                {cat.nombre}{cat.activo ? "" : " · Inactiva"}
              </option>)}
              <option value={GENERAL}>Retos Especiales</option>
            </select>
          </aside>

          <section className="panel contenido">
            <header className="fila">
              <div>
                <h2>{categoria?.nombre ?? "Retos Especiales"}</h2>
                {categoria && <small>
                  {categoria.activo ? "Activa" : "Inactiva"} · Orden {indice + 1} de {categorias.length}
                </small>}
              </div>
              {categoria && <button onClick={() => abrir({ clase: "categoria", obj: categoria })}>
                <Pencil size={15} /> Editar categoría
              </button>}
            </header>

            {categoria && <div className="acciones herramientas">
              <button disabled={busy || indice === 0}
                onClick={() => void guardarCambio("subir", categoria)}>
                <ArrowUp size={15} /> Subir
              </button>
              <button disabled={busy || indice === categorias.length - 1}
                onClick={() => void guardarCambio("bajar", categoria)}>
                <ArrowDown size={15} /> Bajar
              </button>
              <button className="peligro" onClick={() => abrir({
                clase: "borrar_categoria", obj: categoria,
              })}><Trash2 size={15} /> Eliminar categoría</button>
            </div>}

            <div className="pestanas" role="group" aria-label="Tipo de consigna">
              {tipos.map((valor) => (
                <button key={valor} aria-pressed={tipo === valor}
                  onClick={() => { setPestana(valor); limpiar(); }}>
                  {etiquetas[valor].plural} ({contenidos.filter((x) => x.tipo === valor).length})
                </button>
              ))}
            </div>

            <div className="fila">
              <h3>{general && tipo === "castigo" ? "Castigos generales" : etiquetas[tipo].plural}</h3>
              <button className="primario" onClick={() => abrir({
                clase: "consigna",
                obj: {
                  id: crypto.randomUUID(), categoria: seleccion, tipo,
                  texto: "", activo: true,
                },
              })}><Plus size={16} /> Agregar {etiquetas[tipo].singular}</button>
            </div>

            <section className="filtros" aria-label="Filtros de la lista">
              <label>Buscar en esta lista
                <span className="buscador">
                  <Search size={17} aria-hidden="true" />
                  <input type="search" value={busqueda} placeholder="Palabra o frase…"
                    onChange={(e) => setBusqueda(e.target.value)} />
                </span>
              </label>
              <label>Estado
                <select value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
                  <option value="todos">Todos los estados</option>
                  <option value="activos">Activos</option>
                  <option value="inactivos">Inactivos</option>
                </select>
              </label>
              <button disabled={!busqueda && estado === "todos"} onClick={limpiar}>Limpiar</button>
            </section>

            <small className="contador" role="status">
              {palabras.length || estado !== "todos"
                ? `Mostrando ${filtradas.length} de ${cantidad(lista.length, "consigna")}`
                : cantidad(lista.length, "consigna")}
            </small>

            <div className="lista">
              {filtradas.map((item) => (
                <article key={item.id}>
                  <div className="texto-consigna">
                    {item.texto.split(/(\{jugador\}|\{otroJugador\}|\bname\b)/gi)
                      .map((parte, i) => i % 2 ? <mark key={i}>{parte}</mark> : parte)}
                  </div>
                  <div className="acciones">
                    <span className={`estado ${item.activo ? "activo" : ""}`}>
                      {item.activo ? "Activo" : "Inactivo"}
                    </span>
                    {item.turnos != null && <small>{cantidad(item.turnos, "turno")}</small>}
                    <button onClick={() => abrir({ clase: "consigna", obj: item })}>
                      <Pencil size={14} /> Editar
                    </button>
                    <button className="peligro"
                      onClick={() => abrir({ clase: "borrar_consigna", obj: item })}>
                      <Trash2 size={14} /> Eliminar
                    </button>
                  </div>
                </article>
              ))}
              {filtradas.length === 0 && <p className="vacio">
                {lista.length ? "Ninguna consigna coincide con los filtros." : "Todavía no hay consignas en esta lista."}
              </p>}
            </div>
          </section>
        </div>
      </main>

      {mensaje && <div className="aviso" role="status">
        <Check size={16} /> {mensaje}
        <button aria-label="Cerrar aviso" onClick={() => setMensaje("")}><X size={15} /></button>
      </div>}
      {error && !editor && <div className="aviso error" role="alert">
        {error}<button onClick={() => setError("")}>Cerrar</button>
      </div>}
      {editor && <Formulario editor={editor} catalogo={catalogo}
        busy={busy} error={error} guardarCambio={guardarCambio}
        cerrar={() => { setEditor(null); setError(""); }} />}
    </>
  );
}

function App() {
  const [auth, setAuth] = useState<string | null | undefined>(db ? undefined : "demo");
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_evento, sesion) => {
      setAuth(sesion?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let vigente = true;
    setCatalogo(null);
    setError("");
    if (auth && !incompleto) {
      leer().then((datos) => {
        if (vigente) setCatalogo(datos);
      }).catch((e) => {
        if (vigente) setError(mensajeError(e));
      });
    }
    return () => { vigente = false; };
  }, [auth, intento]);

  async function login(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!db || busy) return;
    const datos = new FormData(evento.currentTarget);
    setBusy(true);
    setError("");
    try {
      const resultado = await db.auth.signInWithPassword({
        email: String(datos.get("email")).trim(),
        password: String(datos.get("password")),
      });
      if (resultado.error) throw resultado.error;
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setBusy(false);
    }
  }

  async function salir() {
    if (!db) return;
    const resultado = await db.auth.signOut({ scope: "local" });
    if (resultado.error) throw resultado.error;
  }

  if (catalogo && auth) {
    return <Panel key={auth} catalogo={catalogo} actualizar={setCatalogo}
      salir={db ? salir : undefined} />;
  }

  return (
    <main className="acceso panel">
      <Marca />
      {incompleto ? (
        <p>Completá ambas variables de Supabase y volvé a compilar el panel.</p>
      ) : auth === null ? (
        <form onSubmit={login}>
          <h1>Ingresar al panel</h1>
          <label>Correo
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>Contraseña
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button className="primario" disabled={busy}>{busy ? "Ingresando…" : "Ingresar"}</button>
        </form>
      ) : !error && <p role="status">Cargando catálogo…</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {auth && error && <div className="acciones">
        <button onClick={() => setIntento((valor) => valor + 1)}>Reintentar</button>
        {db && <button onClick={() => void salir().catch((e) => setError(mensajeError(e)))}>
          Cerrar sesión
        </button>}
      </div>}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
