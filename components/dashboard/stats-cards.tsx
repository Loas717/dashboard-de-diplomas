"use client";

import { FileText, Shield, Users, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const stats = [
  {
    label: "Diplomas Emitidos",
    value: "2.847",
    icon: FileText,
    description: "+124 este mês",
  },
  {
    label: "Verificações",
    value: "12.493",
    icon: Shield,
    description: "+892 esta semana",
  },
  {
    label: "Alunos Registrados",
    value: "8.156",
    icon: Users,
    description: "Ativos no sistema",
  },
  {
    label: "Tempo Médio",
    value: "2.4s",
    icon: Clock,
    description: "Para verificação",
  },
];

export function StatsCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{stat.value}</p>
                <p className="mt-1 text-xs text-primary">{stat.description}</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary">
                <stat.icon className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
