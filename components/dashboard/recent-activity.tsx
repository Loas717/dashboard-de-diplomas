"use client";

import { CheckCircle2, Clock, FileText, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const activities = [
  {
    id: 1,
    type: "issued",
    student: "Ana Carolina Mendes",
    ra: "234567",
    course: "Administração",
    time: "Há 5 minutos",
    hash: "0x3f8a...9c2d",
  },
  {
    id: 2,
    type: "verified",
    student: "Pedro Henrique Lima",
    ra: "345678",
    course: "Engenharia Civil",
    time: "Há 12 minutos",
    hash: "0x7b2e...4f1a",
  },
  {
    id: 3,
    type: "issued",
    student: "Fernanda Costa",
    ra: "456789",
    course: "Medicina",
    time: "Há 23 minutos",
    hash: "0x1d5c...8e3b",
  },
  {
    id: 4,
    type: "verified",
    student: "Lucas Rodrigues",
    ra: "567890",
    course: "Direito",
    time: "Há 45 minutos",
    hash: "0x9a4f...2c7e",
  },
  {
    id: 5,
    type: "issued",
    student: "Mariana Santos",
    ra: "678901",
    course: "Psicologia",
    time: "Há 1 hora",
    hash: "0x5e8d...6a9f",
  },
];

export function RecentActivity() {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Clock className="h-5 w-5 text-primary" />
          Atividade Recente
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="flex items-start gap-4 rounded-lg border border-border bg-secondary/30 p-4 transition-colors hover:bg-secondary/50"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  activity.type === "issued"
                    ? "bg-primary/20"
                    : "bg-secondary"
                }`}
              >
                {activity.type === "issued" ? (
                  <FileText className="h-5 w-5 text-primary" />
                ) : (
                  <Shield className="h-5 w-5 text-primary" />
                )}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-foreground">{activity.student}</p>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {activity.type === "issued" ? "Diploma emitido" : "Verificação realizada"} • {activity.course}
                </p>
                <div className="flex items-center gap-2">
                  <code className="rounded bg-secondary px-2 py-0.5 text-xs font-mono text-primary">
                    RA: {activity.ra}
                  </code>
                  <code className="rounded bg-secondary px-2 py-0.5 text-xs font-mono text-muted-foreground">
                    {activity.hash}
                  </code>
                  <CheckCircle2 className="h-3 w-3 text-primary" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
