/**
 * Histórico inventado para a aba EU mostrar como o painel fica com semanas de uso. Nada aqui é do visitante
 * nem do protocolo, e nada é gravado.
 */
import { getLocalDate, getWeekStart } from "../domain/calendar.js";
import { addDays } from "../domain/indicators.js";
import { createEmptyState, type UserData, type UserRecord } from "../domain/records.js";

const WEEKS = 6;
/** Segunda, quarta e sexta. */
const WORKOUT_DAYS = [0, 2, 4];

const LIFTS = [
  { exerciseId: "agachamento-goblet", name: "Agachamento goblet", base: 12, step: 2 },
  { exerciseId: "supino-reto-com-halteres", name: "Supino reto com halteres", base: 10, step: 1 },
  {
    exerciseId: "remada-sentada-na-maquina",
    name: "Remada sentada na máquina",
    base: 25,
    step: 2.5,
  },
];

function buildDay(week: number, day: number, date: string): UserRecord[] {
  const id = `example-${week}-${day}`;
  const records: UserRecord[] = [
    { id: `${id}-diet`, type: "dieta", date, blocks: day % 6 === 5 ? 3 : 4, blockTarget: 4 },
    {
      id: `${id}-sleep`,
      type: "sono",
      date,
      wentToBed: `${addDays(date, -1)}T23:00`,
      gotUp: `${date}T0${6 + (day % 2)}:30`,
      feeling: 3 + (day % 3),
    },
  ];
  if (WORKOUT_DAYS.includes(day))
    records.push({
      id: `${id}-workout`,
      type: "treino",
      date,
      workout: "A",
      state: "finished",
      exercises: LIFTS.map(({ exerciseId, name, base, step }) => ({
        exerciseId,
        name,
        unit: "reps",
        sets: [{ load: base + step * week, reps: 10 + (day % 3) }],
      })),
    });
  if (day === 0)
    records.push({
      id: `${id}-weight`,
      type: "peso",
      date,
      kg: 72 + week * 0.3,
      medidas: { cintura: 82 - week * 0.2, braco: 33 + week * 0.2 },
    });
  return records;
}

export function buildExampleData(today = getLocalDate()): UserData {
  const firstMonday = addDays(getWeekStart(today), -7 * (WEEKS - 1));
  const records: UserRecord[] = [];
  for (let week = 0; week < WEEKS; week += 1)
    for (let day = 0; day < 7; day += 1) {
      const date = addDays(firstMonday, week * 7 + day);
      if (date <= today) records.push(...buildDay(week, day, date));
    }
  return { ...createEmptyState(), records, choices: { blockTarget: 4, anchor: "07:00" } };
}
