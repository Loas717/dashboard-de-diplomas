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
                    <div>
                    <h3 className="text-lg font-semibold text-green-900 mb-2">
                        ✓ Diploma Autêntico
                    </h3>
                    <p className="text-green-800 text-sm">
                        O diploma foi verificado com sucesso e é autêntico.
                    </p>
                    {result.metadata && (
                        <div className="mt-4 bg-white p-3 rounded border border-green-200">
                        <p className="text-xs text-gray-600">
                            <strong>Informações do Diploma:</strong>
                        </p>
                        <pre className="text-xs text-gray-700 mt-2 overflow-auto max-h-48">
                            {JSON.stringify(result.metadata, null, 2)}
                        </pre>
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
