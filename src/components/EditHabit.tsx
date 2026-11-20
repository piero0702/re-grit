"use client";

import { useParams } from "next/navigation";
import { useAppData } from "@/lib/data";
import { HabitForm } from "./HabitForm";
import { Empty, Spinner } from "./ui";

export function EditHabit() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useAppData();
  if (isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  const habit = data?.habits.find((h) => h.id === id);
  if (!habit) return <Empty>Hábito no encontrado</Empty>;
  return <HabitForm habit={habit} />;
}
