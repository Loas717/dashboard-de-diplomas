"use client";

import { useState, useRef } from "react";
import { Upload, CheckCircle, XCircle, Loader2, FileText, LockKeyholeOpen, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { api } from "@/lib/api";

interface VerificationResult {
    autentico: boolean;
    motivo?: string;
    detalhes?: {
        aluno: string;
        curso: string;
        dataEmissao: string;
        issuerAddress: string;
        cid?: string;
    };
    [key: string]: any;
}

export function VerifySection() {
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<VerificationResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [decryptingPdf, setDecryptingPdf] = useState(false);
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [pdfError, setPdfError] = useState<string | null>(null);

    async function verificarDiploma(arquivo: File) {
        const formData = new FormData();
        formData.append('arquivo', arquivo);
        try {
            const response = await api.post('/verificacao/verificacao-json', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            return response.data;
        } catch (error: any) {
            if (error.response?.data) return error.response.data;
            throw error;
        }
    }

    const lerArquivoJson = (arquivo: File): Promise<any> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    resolve(JSON.parse(e.target?.result as string));
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = reject;
            reader.readAsText(arquivo);
        });
    };

    const hexToUint8Array = (hex: string) => {
        return new Uint8Array(hex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
    };

    const descriptografarPDF = async (jsonContent: any, cid: string) => {
        setDecryptingPdf(true);
        setPdfError(null);
        setPdfUrl(null);

        try {
            const keys = jsonContent.credential.credentialSubject?.keys;
            if (!keys || !keys.cipherKey || !keys.cipherIv || !keys.cipherTag) {
                throw new Error("As chaves de descriptografia não foram encontradas neste arquivo JSON.");
            }

            const ipfsRes = await fetch(`https://gateway.pinata.cloud/ipfs/${cid}`);
            if (!ipfsRes.ok) throw new Error("Falha ao baixar o arquivo protegido do IPFS.");
            const encryptedArrayBuffer = await ipfsRes.arrayBuffer();

            const keyBytes = hexToUint8Array(keys.cipherKey);
            const ivBytes = hexToUint8Array(keys.cipherIv);
            const tagBytes = hexToUint8Array(keys.cipherTag);

            const ciphertextWithTag = new Uint8Array(encryptedArrayBuffer.byteLength + tagBytes.byteLength);
            ciphertextWithTag.set(new Uint8Array(encryptedArrayBuffer), 0);
            ciphertextWithTag.set(tagBytes, encryptedArrayBuffer.byteLength);

            const cryptoKey = await window.crypto.subtle.importKey(
                "raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]
            );

            const decryptedBuffer = await window.crypto.subtle.decrypt(
                { name: "AES-GCM", iv: ivBytes },
                cryptoKey,
                ciphertextWithTag
            );

            const blob = new Blob([decryptedBuffer], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            setPdfUrl(url);

        } catch (e: any) {
            console.error("Erro na descriptografia:", e);
            setPdfError(e.message || "Falha técnica ao descriptografar o documento visual.");
        } finally {
            setDecryptingPdf(false);
        }
    };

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
            setPdfUrl(null);
            setPdfError(null);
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
        setPdfUrl(null);
        setPdfError(null);

        try {
            const response = await verificarDiploma(file);
            setResult(response);

            if (response.autentico) {
                const jsonContent = await lerArquivoJson(file);
                const cid = response.detalhes?.cid || jsonContent.blockchain?.cid_pdf;
                
                if (cid) {
                    await descriptografarPDF(jsonContent, cid);
                } else {
                    setPdfError("O código CID do IPFS não foi localizado para puxar o PDF.");
                }
            }

        } catch (err: any) {
            setError(err.message || "Erro ao verificar diploma. Por favor, tente novamente.");
            setResult(null);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setFile(null);
        setResult(null);
        setError(null);
        setPdfUrl(null);
        setPdfError(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    return (
        <div className="space-y-6">
            <Card className="p-6">
                <h2 className="text-2xl font-bold text-foreground mb-4">
                    Verificar Diploma
                </h2>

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

                    {error && (
                        <Alert className="bg-red-500/10 border-red-500/20">
                            <AlertDescription className="text-red-600">{error}</AlertDescription>
                        </Alert>
                    )}

                    <div className="flex gap-3">
                        <Button onClick={handleVerify} disabled={!file || loading} className="flex-1">
                            {loading ? (
                                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Verificando...</>
                            ) : (
                                "Verificar Diploma"
                            )}
                        </Button>
                        {file && (
                            <Button onClick={handleClear} variant="outline" className="flex-1">
                                Limpar
                            </Button>
                        )}
                    </div>
                </div>
            </Card>

            {result && (
                <Card className={`p-6 ${result.autentico ? "bg-green-50" : "bg-red-50"}`}>
                    <div className="flex flex-col gap-4">
                        <div className="flex gap-4">
                            {result.autentico ? (
                                <>
                                    <CheckCircle className="h-8 w-8 text-green-600 flex-shrink-0" />
                                    <div className="w-full">
                                        <h3 className="text-lg font-semibold text-green-900 mb-2">
                                            ✓ Diploma Autêntico
                                        </h3>
                                        <p className="text-green-800 text-sm">
                                            A identidade matemática (Hash) e as assinaturas da Instituição de Ensino são legítimas e coincidem com o registro público na Web3.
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
                                                    <div className="sm:col-span-2">
                                                        <span className="block text-xs text-gray-500 font-medium uppercase">Curso</span>
                                                        <span className="text-gray-900">{result.detalhes.curso}</span>
                                                    </div>
                                                    <div>
                                                        <span className="block text-xs text-gray-500 font-medium uppercase">Data de Emissão</span>
                                                        <span className="text-gray-900 capitalize">
                                                            {new Date(result.detalhes.dataEmissao).toLocaleDateString('pt-BR', {
                                                                day: '2-digit', month: 'long', year: 'numeric'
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
                                        
                                        {/* BLOCO NOVO: VISUALIZADOR DE PDF CRIPTOGRAFADO */}
                                        <div className="mt-4 bg-white p-4 rounded-lg border border-green-200 shadow-sm flex flex-col items-center justify-center py-6 text-center">
                                            {decryptingPdf ? (
                                                <div className="flex flex-col items-center gap-2 text-green-700">
                                                    <Loader2 className="h-8 w-8 animate-spin" />
                                                    <p className="text-sm font-medium">Descriptografando PDF localmente de forma segura...</p>
                                                </div>
                                            ) : pdfUrl ? (
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1.5 rounded-full text-xs font-bold mb-2">
                                                        <LockKeyholeOpen className="h-4 w-4" />
                                                        Documento Descriptografado
                                                    </div>
                                                    <Button asChild className="bg-green-700 hover:bg-green-800 text-white shadow-md">
                                                        <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                                                            <FileText className="mr-2 h-4 w-4" />
                                                            Visualizar PDF Original
                                                        </a>
                                                    </Button>
                                                </div>
                                            ) : pdfError ? (
                                                <div className="flex flex-col items-center gap-2 text-red-600 bg-red-50 p-3 rounded-md w-full border border-red-100">
                                                    <AlertTriangle className="h-6 w-6" />
                                                    <p className="text-sm font-medium">{pdfError}</p>
                                                </div>
                                            ) : null}
                                        </div>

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
                                            {result.motivo || "O diploma não pôde ser autenticado."}
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </Card>
            )}
        </div>
    );
}