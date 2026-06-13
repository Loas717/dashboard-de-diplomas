"use client";

import { useState } from "react";
import { Search, CheckCircle2, XCircle, Loader2, Clock, Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

interface StudentResult {
  ra: string;
  name: string;
  course: string;
  graduationDate: string;
  status: "verified" | "pending" | "not_found";
  blockchainHash?: string;
}

export function SearchSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<StudentResult | null>(null);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setResult(null);

    try {
        const response = await api.get(`/certificados/verificar-por-ra/${encodeURIComponent(searchQuery.trim())}`);
        if(response.data.success === false) {
          setResult({
            ra: searchQuery.trim(),
            name: "",
            course: "",
            graduationDate: "",
            status: "not_found",
          });
          return;
        }
        if (response.data.status === "not_found") {
          setResult({
            ra: searchQuery.trim(),
            name: "",
            course: "",
            graduationDate: "",
            status: "not_found",
          });
        } else {
          setResult({
            ra: response.data.ra,
            name: response.data.name,
            course: response.data.course,
            graduationDate: response.data.graduationDate,
            status: 'verified',
            blockchainHash: response.data.blockchainHash,
          });
        }
    } catch (error) {
      console.error("Erro na busca:", error);
      setResult({
        ra: searchQuery.trim(),
        name: "",
        course: "",
        graduationDate: "",
        status: "not_found",
      });
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Search className="h-5 w-5 text-primary" />
          Buscar Aluno por RA
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Digite o RA do aluno (ex: 123456)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="pl-10 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <Button
            onClick={handleSearch}
            disabled={isSearching || !searchQuery.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isSearching ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Buscando...
              </>
            ) : (
              "Buscar"
            )}
          </Button>
        </div>

        {result && (
          <div className="rounded-lg border border-border bg-secondary/50 p-4">
            {result.status === "not_found" ? (
              <div className="flex items-center gap-3 text-destructive">
                <XCircle className="h-5 w-5" />
                <span>Nenhum registro encontrado para o RA: {result.ra}</span>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground">{result.name}</h3>
                    <p className="text-sm text-muted-foreground">RA: {result.ra}</p>
                  </div>
                  {result.status === "verified" ? (
                    <div className="flex items-center gap-2 rounded-full bg-primary/20 px-3 py-1">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium text-primary">Verificado</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-full bg-yellow-500/20 px-3 py-1">
                      <Clock className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-medium text-yellow-500">Pendente</span>
                    </div>
                  )}
                </div>
                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <span className="text-muted-foreground">Curso:</span>
                    <span className="ml-2 text-foreground">{result.course}</span>
                  </div>
                  {/* <div>
                    <span className="text-muted-foreground">Conclusão:</span>
                    <span className="ml-2 text-foreground">{result.graduationDate}</span>
                  </div> */}
                </div>
                {result.blockchainHash && (
                  <div className="flex items-center gap-2 rounded bg-secondary px-3 py-2">
                    <Shield className="h-4 w-4 text-primary" />
                    <span className="text-xs text-muted-foreground">Hash Blockchain:</span>
                    <code className="text-xs font-mono text-primary">{result.blockchainHash}</code>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Dica: Tente buscar os RAs 123456 ou 789012 para ver exemplos de resultados.
        </p>
      </CardContent>
    </Card>
  );
}
