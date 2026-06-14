"use client";

import { useState } from "react";
import { Search, CheckCircle2, XCircle, Loader2, Shield, AlertTriangle, ExternalLink, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

interface Certificado {
  cid: string;
  hashJson: string;
  dataRegistro: string;
  dataFormatada: string;
  status: string;
  revogado: boolean;
  course: string;
}

interface StudentResult {
  ra: string;
  name: string;
  certificados: Certificado[];
}

export function SearchSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<StudentResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  
  const [revokingHash, setRevokingHash] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setResult(null);
    setNotFound(false);

    try {
        const response = await api.get(`/certificados/verificar-por-ra/${encodeURIComponent(searchQuery.trim())}`);
        
        if (response.data.success === false || response.data.status === "not_found" || !response.data.certificados) {
          setNotFound(true);
          return;
        }
        
        setResult({
          ra: response.data.ra,
          name: response.data.name,
          certificados: response.data.certificados,
        });
        
    } catch (error) {
      console.error("Erro na busca:", error);
      setNotFound(true);
    } finally {
      setIsSearching(false);
    }
  };

  const handleRevogar = async (hashJson: string, cid: string) => {
    const confirmar = window.confirm("Tem certeza que deseja revogar este diploma? Esta ação gasta gás e é irreversível na Blockchain.");
    if (!confirmar) return;

    setRevokingHash(hashJson);

    try {
      const response = await api.post("/certificados/revogar", {
        ra: result?.ra,
        cid: cid
      });

      if (response.data.success) {
        alert("Diploma revogado com sucesso na Blockchain e removido do banco de dados!");
        
        if (result) {
          const certificadosAtualizados = result.certificados.map(cert => {
            if (cert.hashJson === hashJson) {
              return { 
                ...cert, 
                revogado: true, 
                status: "Inválido - Diploma Revogado" 
              };
            }
            return cert;
          });
          
          setResult({ ...result, certificados: certificadosAtualizados });
        }
      } else {
        alert(`Erro ao revogar: ${response.data.error}`);
      }
    } catch (error) {
      console.error("Erro ao processar revogação:", error);
      alert("Falha interna ao tentar se comunicar com o servidor de revogação.");
    } finally {
      setRevokingHash(null);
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
              placeholder="Digite o RA do aluno (ex: RA123)"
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

        {notFound && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-3 text-destructive">
            <XCircle className="h-5 w-5 flex-shrink-0" />
            <span className="text-sm font-medium">Nenhum registro acadêmico localizado para o RA: {searchQuery}</span>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-secondary/30 p-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Perfil do Estudante</span>
              <h3 className="text-xl font-bold text-foreground mt-1">{result.name}</h3>
              <p className="text-sm text-muted-foreground font-mono mt-0.5">RA oficial: {result.ra}</p>
            </div>

            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider pl-1">
              Documentos Ancorados na Web3 ({result.certificados.length})
            </p>

            <div className="space-y-3">
              {result.certificados.map((cert, index) => (
                <div 
                  key={index} 
                  className={`rounded-lg border p-4 shadow-sm transition-colors ${
                    cert.revogado 
                      ? "border-red-500/30 bg-red-500/5" 
                      : "border-green-500/20 bg-green-500/5"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-3 mb-3">
                    <div>
                      <span className="text-xs font-mono text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                        Diploma #{index + 1}
                      </span>
                      <h4 className="font-semibold text-foreground text-md mt-1">
                        Curso: {cert.course}
                      </h4>
                    </div>
                    
                    {cert.revogado ? (
                      <div className="flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/20 px-3 py-1 text-red-600 max-w-fit">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span className="text-xs font-semibold">Revogado</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-full bg-green-500/10 border border-green-500/20 px-3 py-1 text-green-600 max-w-fit">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span className="text-xs font-semibold">Autêntico</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center bg-background/50 p-2 rounded border border-border/40">
                      <span className="text-xs text-muted-foreground">Emissão na Web3:</span>
                      <span className="text-xs font-medium text-foreground">{cert.dataFormatada}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs bg-background/50 p-2 rounded border border-border/40">
                      <Shield className={`h-3.5 w-3.5 ${cert.revogado ? 'text-red-500' : 'text-primary'}`} />
                      <span className="text-muted-foreground font-medium">Hash do JSON:</span>
                      <code className="text-foreground font-mono truncate flex-1 block" title={cert.hashJson}>
                        {cert.hashJson}
                      </code>
                    </div>

                    {cert.cid && (
                      <div className="flex items-center justify-between text-xs bg-background/50 p-2 rounded border border-border/40">
                        <div className="flex items-center gap-2 truncate mr-2">
                          <span className="text-muted-foreground font-medium">IPFS CID (Visual):</span>
                          <code className="text-muted-foreground font-mono truncate" title={cert.cid}>{cert.cid}</code>
                        </div>
                        <a 
                          href={`https://pinata.cloud/ipfs/${cert.cid}`}
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-1 text-xs font-medium flex-shrink-0"
                        >
                          Visualizar <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}

                    {!cert.revogado && (
                      <div className="flex justify-end pt-2 mt-1 border-t border-dashed border-border/50">
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-8 text-xs font-medium bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5"
                          disabled={revokingHash !== null}
                          onClick={() => handleRevogar(cert.hashJson, cert.cid)}
                        >
                          {revokingHash === cert.hashJson ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Processando na L2...
                            </>
                          ) : (
                            <>
                              <Trash2 className="h-3.5 w-3.5" />
                              Revogar Diploma
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  );
}