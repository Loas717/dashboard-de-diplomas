"use client";

import { useState } from "react";
import axios from "axios";
import { BrowserProvider, Contract } from "ethers";
import { Search, CheckCircle2, XCircle, Loader2, Shield, AlertTriangle, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { switchToTestNetwork, TEST_NETWORKS, type TestChainId } from "@/lib/blockchain-networks";

interface Certificado {
  id: number;
  documentHash: string;
  issueDate: string;
  loteId: number;
  revogado: boolean;
  courseName: string;
}

interface StudentResult {
  ra: string;
  name: string;
  certificados: Certificado[];
}

type MetaMaskWindow = Window & typeof globalThis & {
  ethereum?: {
    request: (args: { method: string; params?: any[] }) => Promise<any>
  }
}

export function SearchSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<StudentResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [revokingHash, setRevokingHash] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setResult(null);
    setNotFound(false);
    setSearchError("");

    try {
        const response = await api.get(`/certificados/buscar-lote-por-ra/${encodeURIComponent(searchQuery.trim())}`);
        
        if (response.data.success === false || !Array.isArray(response.data.certificados) || response.data.certificados.length === 0) {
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
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        setNotFound(true);
      } else {
        setSearchError("Não foi possível buscar os certificados. Tente novamente.");
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleRevogar = async (documentHash: string) => {
    if (!window.confirm("Tem certeza que deseja revogar este diploma? Esta ação é irreversível na blockchain.")) {
      return;
    }

    setRevokingHash(documentHash);

    let submittedTxHash: string | undefined;
    try {
      const ethereum = (window as MetaMaskWindow).ethereum;
      if (!ethereum) {
        throw new Error("MetaMask não detectada. Instale a extensão e tente novamente.");
      }

      const profile = await api.get("/institutions/me");
      const institution = profile.data?.institution;
      if (!institution?.walletAddress || !institution?.contractAddress) {
        throw new Error("Cadastre a carteira e o contrato da instituição antes de revogar.");
      }
      const chainId = String(institution.chainId || "421614");
      if (!Object.hasOwn(TEST_NETWORKS, chainId)) {
        throw new Error("A rede configurada para este contrato não é suportada.");
      }

      await ethereum.request({ method: "eth_requestAccounts" });
      await switchToTestNetwork(ethereum, chainId as TestChainId);
      const provider = new BrowserProvider(ethereum);
      const signer = await provider.getSigner();
      const signerAddress = await signer.getAddress();
      if (signerAddress.toLowerCase() !== institution.walletAddress.toLowerCase()) {
        throw new Error("Conecte a carteira institucional cadastrada para revogar este certificado.");
      }

      const contract = new Contract(
        institution.contractAddress,
        ["function revogarCertificadoMerkle(bytes32 documentHash)"],
        signer,
      );
      const transaction = await contract.revogarCertificadoMerkle(documentHash);
      submittedTxHash = transaction.hash;
      await transaction.wait();
      await api.post("/certificados/revogar-lote", { documentHash, txHash: transaction.hash });

      setResult((currentResult) => currentResult
        ? {
            ...currentResult,
            certificados: currentResult.certificados.map((certificado) =>
              certificado.documentHash === documentHash
                ? { ...certificado, revogado: true }
                : certificado,
            ),
          }
        : currentResult);
    } catch (error) {
      console.error("Erro ao revogar certificado em lote:", error);
      const message = axios.isAxiosError(error)
        ? error.response?.data?.details || error.response?.data?.error
        : error instanceof Error
          ? error.message
          : "Não foi possível revogar este certificado.";
      alert(
        submittedTxHash
          ? `${message} A transação foi enviada (${submittedTxHash}); contate o suporte antes de tentar novamente.`
          : message,
      );
    } finally {
      setRevokingHash(null);
    }
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Search className="h-5 w-5 text-primary" />
          Buscar Certificados por RA
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Digite o RA do aluno"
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
            <span className="text-sm font-medium">Nenhum certificado emitido em lote foi encontrado para o RA: {searchQuery}</span>
          </div>
        )}

        {searchError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-3 text-destructive">
            <XCircle className="h-5 w-5 flex-shrink-0" />
            <span className="text-sm font-medium">{searchError}</span>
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
              Certificados Emitidos em Lote ({result.certificados.length})
            </p>

            <div className="space-y-3">
              {result.certificados.map((cert) => (
                <div 
                  key={cert.id}
                  className={`rounded-lg border p-4 shadow-sm transition-colors ${
                    cert.revogado 
                      ? "border-red-500/30 bg-red-500/5" 
                      : "border-green-500/20 bg-green-500/5"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-3 mb-3">
                    <div>
                      <span className="text-xs font-mono text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                        Lote #{cert.loteId}
                      </span>
                      <h4 className="font-semibold text-foreground text-md mt-1">
                        Curso: {cert.courseName}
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
                      <span className="text-xs font-medium text-foreground">
                        {new Date(cert.issueDate).toLocaleDateString("pt-BR")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs bg-background/50 p-2 rounded border border-border/40">
                      <Shield className={`h-3.5 w-3.5 ${cert.revogado ? 'text-red-500' : 'text-primary'}`} />
                      <span className="text-muted-foreground font-medium">Hash do certificado:</span>
                      <code className="text-foreground font-mono truncate flex-1 block" title={cert.documentHash}>
                        {cert.documentHash}
                      </code>
                    </div>

                    {!cert.revogado && (
                      <div className="flex justify-end pt-2 mt-1 border-t border-dashed border-border/50">
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-8 text-xs font-medium"
                          disabled={revokingHash !== null}
                          onClick={() => handleRevogar(cert.documentHash)}
                        >
                          {revokingHash === cert.documentHash ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Revogando...
                            </>
                          ) : (
                            <>
                              <Trash2 className="h-3.5 w-3.5" />
                              Revogar diploma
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