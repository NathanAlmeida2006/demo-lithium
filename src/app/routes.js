import { useEffect, useRef, useState } from "react";
import { buildLink } from "../components/ui/format.js";
import { isPastDay } from "../domain/calendar.js";

/**
 * O que o App entrega para uma tela montar as suas props.
 * @typedef {object} RouteContext
 * @property {import("../domain/records.js").UserData} userData
 * @property {string} segment
 * @property {string} sessionId
 * @property {string} pillar
 * @property {string|null} returnRoute
 * @property {(type: string, id?: string) => void} onOpenRecord
 * @property {(record: {type: string, id: string}) => void} onEdit
 */

/**
 * Uma linha da tabela de telas.
 * @typedef {object} Route
 * @property {string} [name]
 * @property {string} [aba]
 * @property {boolean} [pillar]
 * @property {() => Promise<unknown>} [carregar]
 * @property {(context: RouteContext) => object} [props]
 */

/**
 * A rota mora no hash (`#/trilha/hipertrofia/s01/modulo-02`): funciona offline,
 * sem servidor que conheça os caminhos, e sem biblioteca de roteamento.
 *
 * Uma linha por tela. `name` põe a tela na barra; `aba` diz qual aba fica marcada
 * (o Kit é da Trilha, o Anotar é do Registro); `pillar` leva o protocolo no caminho;
 * `carregar` baixa a tela sob demanda; `props` monta o que ela recebe do App.
 * O Anotar do treino não é sob demanda: ele fica no pacote principal, no App.
 */
/** @type {Record<string, Route>} */
export const ROUTES = {
  hoje: { name: "Hoje" },
  trilha: { name: "Trilha", pillar: true },
  exercicios: {
    name: "Exercícios",
    carregar: () =>
      import("../screens/exercises/ExercisesScreen.jsx").then((module) => module.ExercisesScreen),
    props: (context) => ({ categoryId: context.segment, exerciseId: context.sessionId }),
  },
  registros: {
    name: "Registro",
    carregar: () =>
      import("../screens/records/RecordsScreen.jsx").then((module) => module.RecordsScreen),
    props: (context) => ({
      userData: context.userData,
      onOpenRecord: context.onOpenRecord,
      onEdit: context.onEdit,
    }),
  },
  eu: {
    name: "EU",
    carregar: () => import("../screens/me/MeScreen.jsx").then((module) => module.MeScreen),
    props: (context) => ({
      tab: context.segment,
      userData: context.userData,
    }),
  },
  kit: {
    aba: "trilha",
    pillar: true,
    carregar: () => import("../screens/kit/GuideScreen.jsx").then((module) => module.GuideScreen),
    props: (context) => ({
      pillar: context.pillar,
      destination: context.sessionId,
      returnRoute: context.returnRoute,
    }),
  },
  anotar: {
    aba: "registros",
    carregar: () => import("../screens/records/LogScreen.jsx").then((module) => module.LogScreen),
    props: (context) => ({
      userData: context.userData,
      type: context.segment,
      ...getRecordDestination(context.sessionId),
    }),
  },
};

/** As abas da barra, na ordem da tabela. Cada uma é [id, nome]. */
export const TABS = Object.entries(ROUTES).flatMap(([id, route]) =>
  route.name ? [[id, route.name]] : [],
);

/**
 * O terceiro trecho do Anotar é o registro a editar ou, vindo do calendário, o dia a anotar.
 * @param {string} session - Terceiro trecho da rota: data (dia passado) ou id do registro.
 * @returns {{day?: string, recordId?: string}} Parâmetros do registro para a tela.
 */
export const getRecordDestination = (session) =>
  isPastDay(session) ? { day: session } : { recordId: session };

/**
 * Lê o hash e devolve a rota como lista de trechos. Sem hash, a Hoje.
 * @returns {string[]} Trechos da rota, por exemplo ["trilha", "hipertrofia", "s01"].
 */
function readRoute() {
  const hash = window.location.hash;
  if (!hash || hash === "#conteudo") return ["hoje"];
  try {
    return decodeURIComponent(hash.replace(/^#\/?/, "")).split("/");
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return ["invalida"];
  }
}

/**
 * A rota atual e o caminho de volta. Quem sai de uma atividade para o Kit ganha
 * o "voltar à atividade"; qualquer outra navegação o esquece.
 * @returns {{route: string[], returnTo: string|null}} A rota atual e o endereço de volta, se houver.
 */
export function useRoute() {
  const [route, setRoute] = useState(readRoute);
  const [returnRoute, setReturnRoute] = useState(/** @type {string|null} */ (null));
  const previous = useRef(route);

  useEffect(() => {
    const handleNavigate = () => {
      const next = readRoute();
      const [previousScreen, , previousSession] = previous.current;
      if (next[0] === "kit" && previousScreen === "trilha" && previousSession)
        setReturnRoute(buildLink(...previous.current));
      else if (next[0] !== "kit") setReturnRoute(null);
      previous.current = next;
      setRoute(next);
    };
    window.addEventListener("hashchange", handleNavigate);
    return () => window.removeEventListener("hashchange", handleNavigate);
  }, []);

  return { route, returnTo: returnRoute };
}
