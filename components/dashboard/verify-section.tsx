"use client";

import { useState, useRef } from "react";
import { Upload, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { api } from "@/lib/api";

interface VerificationResult {
    autentico: boolean;
    motivo?: string;
    [key: string]: any;
}

export function VerifySection() {
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<VerificationResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    async function verificarDiploma(arquivo: File) {
        const formData = new FormData();
        formData.append('arquivo', arquivo);
            try {
                const response = await api.post('/verificacao/verificacao-json', formData, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
                return response.data;
            } catch (error: any) {
                if (error.response?.data) {
                    return error.response.data;
                }
                throw error;
            }
        }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
        if (selectedFile.type !== "application/json") {
            setError("Por favor, selecione um arquivo JSON válido.");
            setFile(null);
            return;
        }
        setFile(selectedFile);
        setError(null);
        setResult(null);
        }
    };

    const handleVerify = async () => {
        if (!file) {
        setError("Por favor, selecione um arquivo para verificar.");
        return;
        }

        setLoading(true);
        setError(null);
        setResult(null);

        try {
        const response = await verificarDiploma(file);
        setResult(response);
        } catch (err: any) {
        setError(
            err.message || "Erro ao verificar diploma. Por favor, tente novamente."
        );
        setResult(null);
        } finally {
        setLoading(false);
        }
    };

    const handleClear = () => {
        setFile(null);
        setResult(null);
        setError(null);
        if (fileInputRef.current) {
        fileInputRef.current.value = "";
        }
    };

    return (
        <div className="space-y-6">
        <Card className="p-6">
            <h2 className="text-2xl font-bold text-foreground mb-4">
            Verificar Diploma
            </h2>

            {/* Upload Area */}
            <div className="space-y-4">
            <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
            >
                <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
                />

                <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-foreground font-medium">
                {file ? file.name : "Clique para selecionar arquivo JSON"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                ou arraste o arquivo aqui
                </p>
            </div>

            {/* Error Alert */}
            {error && (
                <Alert className="bg-red-500/10 border-red-500/20">
                <AlertDescription className="text-red-600">
                    {error}
                </AlertDescription>
                </Alert>
            )}

            {/* Buttons */}
            <div className="flex gap-3">
                <Button
                onClick={handleVerify}
                disabled={!file || loading}
                className="flex-1"
                >
                {loading ? (
                    <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verificando...
                    </>
                ) : (
                    "Verificar Diploma"
                )}
                </Button>
                {file && (
                <Button
                    onClick={handleClear}
                    variant="outline"
                    className="flex-1"
                >
                    Limpar
                </Button>
                )}
            </div>
            </div>
        </Card>

        {/* Result */}
        {result && (
            <Card className={`p-6 ${result.autentico ? "bg-green-50" : "bg-red-50"}`}>
            <div className="flex gap-4">
                {result.autentico ? (
                <>
                    <CheckCircle className="h-8 w-8 text-green-600 flex-shrink-0" />
                    <div className="w-full">
                        <h3 className="text-lg font-semibold text-green-900 mb-2">
                        ✓ Diploma Autêntico
                        </h3>
                        <p className="text-green-800 text-sm">
                        {"O diploma foi verificado com sucesso e é autêntico."}
                        </p>

                        {result.detalhes && (
                        <div className="mt-4 bg-white p-4 rounded-lg border border-green-200 shadow-sm w-full">
                            <p className="text-sm font-semibold text-gray-800 border-b border-gray-100 pb-2 mb-3">
                            Informações da Credencial Verificável
                            </p>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4 text-sm">
                            <div>
                                <span className="block text-xs text-gray-500 font-medium uppercase">Aluno</span>
                                <span className="text-gray-900 font-semibold">{result.detalhes.aluno}</span>
                            </div>
                            
                            {/* <div>
                                <span className="block text-xs text-gray-500 font-medium uppercase">RA</span>
                                <span className="text-gray-900">{result.detalhes.ra}</span>
                            </div> */}
                            
                            <div className="sm:col-span-2">
                                <span className="block text-xs text-gray-500 font-medium uppercase">Curso</span>
                                <span className="text-gray-900">{result.detalhes.curso}</span>
                            </div>
                            
                            <div>
                                <span className="block text-xs text-gray-500 font-medium uppercase">Data de Emissão</span>
                                <span className="text-gray-900 capitalize">
                                {new Date(result.detalhes.dataEmissao).toLocaleDateString('pt-BR', { 
                                    day: '2-digit', 
                                    month: 'long', 
                                    year: 'numeric' 
                                })}
                                </span>
                            </div>
                            
                            <div className="sm:col-span-2 truncate" title={result.detalhes.issuerAddress}>
                                <span className="block text-xs text-gray-500 font-medium uppercase">Assinatura Oficial (Blockchain)</span>
                                <code className="text-xs text-gray-600 bg-gray-50 px-1 py-0.5 rounded">
                                {result.detalhes.issuerAddress}
                                </code>
                            </div>
                            </div>
                        </div>
                        )}
                    </div>
                    </>
                ) : (
                <>
                    <XCircle className="h-8 w-8 text-red-600 flex-shrink-0" />
                    <div>
                    <h3 className="text-lg font-semibold text-red-900 mb-2">
                        ✗ Diploma Inválido
                    </h3>
                    <p className="text-red-800 text-sm">
                        {result.motivo ||
                        "O diploma não pôde ser autenticado."}
                    </p>
                    </div>
                </>
                )}
            </div>
            </Card>
        )}
        </div>
    );
}
