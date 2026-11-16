"use client";

import { useState, useRef } from "react";
import jsQR from "jsqr";
import { Upload, CheckCircle, XCircle, Loader2, FileText, LockKeyholeOpen, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { api } from "@/lib/api";

interface VerificationResult {
    tipo?: "mec-xml";
    status?: "invalido" | "inconclusivo" | "assinatura_verificada";
    autentico?: boolean;
    motivo?: string;
    emissorReconhecido?: boolean;
    nomeInstituicao?: string;
    validacoes?: {
        esquema?: { valido: boolean; versao?: string; erros?: string[] };
        assinaturas?: { total: number; validas: number };
        cadeiaIcpBrasil?: { status: string };
        revogacao?: { status: string };
        carimboTempo?: { status: string };
    };
    detalhes?: {
        aluno: string;
        curso: string;
        instituicao?: string | null;
        dataConclusao?: string | null;
        dataExpedicao?: string | null;
        dataRegistro?: string | null;
        dataEmissao: string;
        issuerAddress: string;
        cid?: string;
        transactionHash?: string;
    };
    [key: string]: any;
}

function statusMecLabel(status?: string) {
    const labels: Record<string, string> = {
        valida: "Válida",
        invalida: "Inválida",
        inconclusiva: "Inconclusiva",
        revogada: "Revogada",
        nao_revogada: "Não consta como revogada nas LCRs fornecidas",
        nao_avaliada: "Não avaliada",
        nao_verificado: "Não verificado",
    };
    return status ? labels[status] || status : "Não avaliada";
}

export function VerifySection() {
    const [mode, setMode] = useState<"arquivo" | "camera">("arquivo");
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<VerificationResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [scanning, setScanning] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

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

    async function verificarDiplomaDigitalXml(arquivo: File) {
        const formData = new FormData();
        formData.append('arquivo', arquivo);
        try {
            const response = await api.post('/verificacao/diploma-digital', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            return response.data;
        } catch (error: any) {
            if (error.response?.data?.tipo === 'mec-xml') return error.response.data;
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

    const lerQrCodeDeImagem = async (arquivo: File): Promise<any> => {
        const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("Não foi possível ler a imagem do QR Code."));
            reader.readAsDataURL(arquivo);
        });

        const imagem = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("A imagem do QR Code está corrompida ou não é válida."));
            img.src = dataUrl;
        });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
            throw new Error("Seu navegador não suportou a leitura do QR Code.");
        }

        canvas.width = imagem.width;
        canvas.height = imagem.height;
        context.drawImage(imagem, 0, 0, canvas.width, canvas.height);

        const imagemData = context.getImageData(0, 0, canvas.width, canvas.height);
        const codigo = jsQR(imagemData.data, canvas.width, canvas.height);

        if (!codigo) {
            throw new Error("Não foi possível ler o QR Code. Verifique se a imagem contém o JSON do diploma.");
        }

        try {
            return JSON.parse(codigo.data);
        } catch {
            throw new Error("O QR Code foi lido, mas o conteúdo não é um JSON válido do diploma.");
        }
    };

    const prepararArquivoParaVerificacao = async (arquivo: File): Promise<File> => {
        if (arquivo.type.startsWith("image/")) {
            const jsonConteudo = await lerQrCodeDeImagem(arquivo);
            return new File([JSON.stringify(jsonConteudo, null, 2)], `${arquivo.name.replace(/\.[^/.]+$/, "")}.json`, {
                type: "application/json",
            });
        }

        return arquivo;
    };

    const criarArquivoJson = (jsonContent: any) => {
        return new File([JSON.stringify(jsonContent, null, 2)], "diploma.json", {
            type: "application/json",
        });
    };

    const verificarJson = async (jsonContent: any) => {
        const arquivoParaVerificar = criarArquivoJson(jsonContent);
        const response = await verificarDiploma(arquivoParaVerificar);
        setResult(response);

        if (response.autentico) {
            const cid = response.detalhes?.cid || jsonContent?.ipfsLink?.match(/ipfs\/([^/?]+)/)?.[1];

            if (cid) {
                await descriptografarPDF(jsonContent, cid);
            } else {
                setPdfError("O código CID do IPFS não foi localizado para puxar o PDF.");
            }
        }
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
            const isJson = selectedFile.type === "application/json" || selectedFile.name.toLowerCase().endsWith(".json");
            const isXml = selectedFile.type === "application/xml" || selectedFile.type === "text/xml" || selectedFile.name.toLowerCase().endsWith(".xml");
            const isImage = selectedFile.type.startsWith("image/");

            if (!isJson && !isXml && !isImage) {
                setError("Selecione um arquivo XML ou JSON, ou uma imagem com QR Code do diploma.");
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

    const pararCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setScanning(false);
    };

    const iniciarCamera = async () => {
        if (!navigator?.mediaDevices?.getUserMedia) {
            setError("Este navegador não suporta leitura de câmera para QR Code.");
            return;
        }

        setError(null);
        setResult(null);
        setPdfUrl(null);
        setPdfError(null);
        setScanning(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: "environment" },
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: false,
            });

            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }

            const verificarFrame = () => {
                if (!videoRef.current || !canvasRef.current || !streamRef.current) {
                    return;
                }

                const video = videoRef.current;
                const canvas = canvasRef.current;
                const context = canvas.getContext("2d");

                if (!context) {
                    setScanning(false);
                    return;
                }

                if (video.readyState >= 2) {
                    canvas.width = video.videoWidth || 640;
                    canvas.height = video.videoHeight || 480;
                    context.drawImage(video, 0, 0, canvas.width, canvas.height);

                    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
                    const code = jsQR(imageData.data, canvas.width, canvas.height);

                    if (code) {
                        try {
                            const jsonConteudo = JSON.parse(code.data);
                            pararCamera();
                            setFile(null);
                            setLoading(true);
                            verificarJson(jsonConteudo).finally(() => setLoading(false));
                            return;
                        } catch {
                            setError("O QR Code foi lido, mas o conteúdo não é um JSON válido do diploma.");
                            pararCamera();
                            return;
                        }
                    }
                }

                if (streamRef.current) {
                    requestAnimationFrame(verificarFrame);
                }
            };

            requestAnimationFrame(verificarFrame);
        } catch (err: any) {
            setError(err?.message || "Não foi possível abrir a câmera para ler o QR Code.");
            setScanning(false);
        }
    };

    const handleVerify = async () => {
        if (!file) {
            setError("Por favor, selecione um arquivo ou use a câmera para verificar.");
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);
        setPdfUrl(null);
        setPdfError(null);

        try {
            if (file.name.toLowerCase().endsWith(".xml")) {
                setResult(await verificarDiplomaDigitalXml(file));
            } else {
                const arquivoParaVerificar = await prepararArquivoParaVerificacao(file);
                const jsonContent = await lerArquivoJson(arquivoParaVerificar);
                await verificarJson(jsonContent);
            }
        } catch (err: any) {
            setError(err.message || "Erro ao verificar diploma. Por favor, tente novamente.");
            setResult(null);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        pararCamera();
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
                    <div className="flex gap-2 rounded-lg border border-border bg-muted/30 p-1">
                        <Button
                            type="button"
                            variant={mode === "arquivo" ? "default" : "ghost"}
                            className="flex-1"
                            onClick={() => {
                                pararCamera();
                                setMode("arquivo");
                            }}
                        >
                            Enviar arquivo
                        </Button>
                        <Button
                            type="button"
                            variant={mode === "camera" ? "default" : "ghost"}
                            className="flex-1"
                            onClick={() => {
                                setMode("camera");
                                setError(null);
                            }}
                        >
                            Usar câmera
                        </Button>
                    </div>

                    {mode === "arquivo" ? (
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xml,.json,image/*"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                            <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                            <p className="text-foreground font-medium">
                                {file ? file.name : "Clique para selecionar XML, JSON ou imagem"}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                                XML verifica o XSD e a assinatura; imagem lê o QR Code
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="flex gap-3">
                                <Button onClick={iniciarCamera} variant={scanning ? "secondary" : "default"} className="flex-1">
                                    {scanning ? "Escaneando..." : "Abrir câmera"}
                                </Button>
                                {scanning && (
                                    <Button onClick={pararCamera} variant="outline" className="flex-1">
                                        Parar câmera
                                    </Button>
                                )}
                            </div>

                            <div className="relative overflow-hidden rounded-xl border border-border bg-black/5">
                                <video ref={videoRef} className={`w-full max-h-[320px] object-cover ${scanning ? "block" : "hidden"}`} playsInline muted />
                                <canvas ref={canvasRef} className="hidden" />
                                {!scanning && (
                                    <div className="flex min-h-[180px] items-center justify-center text-sm text-muted-foreground">
                                        Câmera em espera
                                    </div>
                                )}
                            </div>
                        </>
                    )}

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

            {result?.tipo === "mec-xml" ? (
                <Card className={`p-6 text-gray-900 ${
                    result.status === "assinatura_verificada"
                        ? "bg-green-50"
                        : result.status === "invalido"
                            ? "bg-red-50"
                            : "bg-amber-50"
                }`}>
                    <div className="flex items-start gap-4">
                        {result.status === "assinatura_verificada" ? (
                            <CheckCircle className="h-8 w-8 text-green-600 flex-shrink-0" />
                        ) : result.status === "invalido" ? (
                            <XCircle className="h-8 w-8 text-red-600 flex-shrink-0" />
                        ) : (
                            <AlertTriangle className="h-8 w-8 text-amber-600 flex-shrink-0" />
                        )}
                        <div className="w-full space-y-4">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">
                                    {result.status === "assinatura_verificada"
                                        ? "Assinaturas XML verificadas"
                                        : result.status === "invalido"
                                            ? "XML ou assinatura inválida"
                                            : "Verificação inconclusiva"}
                                </h3>
                                {result.motivo && <p className="mt-1 text-sm text-gray-700">{result.motivo}</p>}
                            </div>

                            <dl className="grid gap-3 text-sm sm:grid-cols-2">
                                <div>
                                    <dt className="font-medium">Esquema MEC v{result.validacoes?.esquema?.versao || "1.05"}</dt>
                                    <dd>{result.validacoes?.esquema?.valido ? "Conforme" : "Não validado"}</dd>
                                </div>
                                <div>
                                    <dt className="font-medium">Assinaturas XMLDSig</dt>
                                    <dd>
                                        {result.validacoes?.assinaturas
                                            ? `${result.validacoes.assinaturas.validas}/${result.validacoes.assinaturas.total} válidas`
                                            : "Não validadas"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-medium">Cadeia ICP-Brasil</dt>
                                    <dd>{statusMecLabel(result.validacoes?.cadeiaIcpBrasil?.status)}</dd>
                                </div>
                                <div>
                                    <dt className="font-medium">Revogação (LCR)</dt>
                                    <dd>{statusMecLabel(result.validacoes?.revogacao?.status)}</dd>
                                </div>
                            </dl>

                            {result.detalhes && (
                                <dl className="grid gap-3 rounded-lg border bg-white p-4 text-sm text-gray-900 sm:grid-cols-2">
                                    {result.detalhes.aluno && <div><dt className="text-xs font-medium uppercase text-gray-700">Diplomado</dt><dd>{result.detalhes.aluno}</dd></div>}
                                    {result.detalhes.curso && <div><dt className="text-xs font-medium uppercase text-gray-700">Curso</dt><dd>{result.detalhes.curso}</dd></div>}
                                    {result.detalhes.instituicao && <div><dt className="text-xs font-medium uppercase text-gray-700">Instituição emissora</dt><dd>{result.detalhes.instituicao}</dd></div>}
                                    {result.detalhes.dataRegistro && <div><dt className="text-xs font-medium uppercase text-gray-700">Data de registro</dt><dd>{result.detalhes.dataRegistro}</dd></div>}
                                </dl>
                            )}

                            <Alert className="border-amber-300 bg-amber-50">
                                <AlertTriangle className="h-4 w-4 text-amber-700" />
                                <AlertDescription className="text-amber-900">
                                    O carimbo do tempo e a situação do registro do diploma no MEC não são validados por esta integração. Para uma conferência oficial, use o{" "}
                                    <a className="font-medium underline" href="https://verificadordiplomadigital.mec.gov.br/diploma" target="_blank" rel="noopener noreferrer">
                                        Verificador de Diploma Digital do MEC
                                    </a>.
                                </AlertDescription>
                            </Alert>
                        </div>
                    </div>
                </Card>
            ) : result && (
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

                                        {result.emissorReconhecido === true && (
                                            <Alert className="mt-4 border-green-300 bg-green-50">
                                                <CheckCircle className="h-4 w-4 text-green-700" />
                                                <AlertDescription className="text-green-900">
                                                    <strong>{result.nomeInstituicao}</strong> É uma instituição verificável e reconhecida no registro oficial.
                                                </AlertDescription>
                                            </Alert>
                                        )}

                                        {result.emissorReconhecido === false && (
                                            <Alert className="mt-4 border-amber-300 bg-amber-50">
                                                <AlertTriangle className="h-4 w-4 text-amber-700" />
                                                <AlertDescription className="text-amber-900">
                                                    A assinatura e os dados do diploma são válidos, mas a instituição emissora não está reconhecida ou está inativa no registro oficial.
                                                </AlertDescription>
                                            </Alert>
                                        )}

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
                                                    <div>
                                                        <span className="block text-xs text-gray-500 font-medium uppercase">Ver Transação de Ancoragem na Arbitrum</span>
                                                        <span className="text-gray-900 capitalize">
                                                            <a href={`https://sepolia.arbiscan.io/tx/${result.detalhes.transactionHash}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">
                                                                Ver na Blockchain
                                                            </a>
                                                        </span>
                                                    </div>
                                                    {/* <div>
                                                        <span className="block text-xs text-gray-500 font-medium uppercase">Ver Contrato inteligente</span>
                                                        <span className="text-gray-900 capitalize">
                                                            <a href={`https://sepolia.arbiscan.io/address/${result.detalhes.issuerAddress}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">
                                                                Ver na Blockchain
                                                            </a>
                                                        </span>
                                                    </div> */}
                                                </div>
                                            </div>
                                        )}
                                        
{/*                                         <div className="mt-4 bg-white p-4 rounded-lg border border-green-200 shadow-sm flex flex-col items-center justify-center py-6 text-center">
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
                                        </div> */}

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