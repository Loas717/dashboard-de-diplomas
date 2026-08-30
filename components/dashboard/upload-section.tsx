"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Upload, FileText, X, CheckCircle2, Loader2, Hash, GraduationCap, User, Download, Copy, ExternalLink, QrCode } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { QRCodeSVG } from "qrcode.react";

interface UploadedFile {
  id: string;
  name: string;
  size: string;
  status: "pending" | "uploading" | "processing" | "verified" | "error";
  txHash?: string;
  ipfsLink?: string;
  credentialObject?: any; 
}

interface StudentOption {
  id: number;
  fullName: string;
  ra: string;
  email?: string;
  role?: string;
}

export function UploadSection() {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [studentName, setStudentName] = useState("");
  const [course, setCourse] = useState("");
  const [ra, setRa] = useState("");
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const carregarAlunos = async () => {
      try {
        const response = await api.get("users/get-alunos");
        const alunos = Array.isArray(response.data)
          ? response.data.filter((aluno: any) => aluno && aluno.role === "aluno" && aluno.ra)
          : [];

        setStudents(alunos);

        if (alunos.length > 0) {
          const primeiroAluno = alunos[0];
          setRa(String(primeiroAluno.ra));
          setStudentName(primeiroAluno.fullName || "");
        }
      } catch (error) {
        console.error("Erro ao carregar alunos:", error);
      }
    };

    carregarAlunos();
  }, []);

  const handleStudentChange = (value: string) => {
    const alunoSelecionado = students.find((aluno) => String(aluno.ra) === value);

    setRa(value);
    setStudentName(alunoSelecionado ? alunoSelecionado.fullName : "");
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = useCallback((file: File) => {
    const fileId = Math.random().toString(36).substring(7);
    const newFile: UploadedFile = {
      id: fileId,
      name: file.name,
      size: `${(file.size / 1024).toFixed(1)} KB`,
      status: "pending",
    };

    setSelectedFile(file);
    setFiles([newFile]);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = Array.from(e.dataTransfer.files).find(
        (file) => file.type === "application/pdf"
      );

      if (file) {
        processFile(file);
      }
    },
    [processFile]
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      const file = Array.from(e.target.files).find(
        (file) => file.type === "application/pdf"
      );
      if (file) {
        processFile(file);
      }
    }
  };

  const handleEmitirDiplomas = async () => {
    if (!selectedFile || files.length === 0) {
      return;
    }
    console.log("Emitindo diploma para:", studentName, course, ra);
    if (!studentName || !course || !ra) {
      alert("Por favor, preencha todos os campos do aluno antes de emitir.");
      return;
    }

    setFiles([{ ...files[0], status: "uploading" }]);

    const formData = new FormData();
    formData.append("arquivo", selectedFile); 
    formData.append("nome", studentName);
    formData.append("curso", course);
    formData.append("ra", ra);

    try {
      const response = await api.post("certificados/registrarIPFS", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      
      const tx = response.data.blockchain?.blockchaintx || response.data.blockchain?.blockchainTx;
      const cid = response.data.blockchain?.cid_pdf;
      const ipfsUrl = cid ? `https://gateway.pinata.cloud/ipfs/${cid}` : "";

      setFiles([{ 
        ...files[0], 
        status: "verified",
        txHash: tx,
        ipfsLink: ipfsUrl,
        credentialObject: response.data 
      }]);

      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      alert("Certificado emitido e ancorado na Blockchain com sucesso!");
    } catch (error) {
      console.error("Erro na emissão:", error);
      alert("Erro ao emitir Certificado. Tente novamente.");
      setFiles([{ ...files[0], status: "error" }]);
    }
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const getStatusIcon = (status: UploadedFile["status"]) => {
    switch (status) {
      case "pending":
      case "uploading":
      case "processing":
        return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
      case "verified":
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case "error":
        return <X className="h-4 w-4 text-destructive" />;
    }
  };

  const getStatusText = (status: UploadedFile["status"]) => {
    switch (status) {
      case "pending":
        return "Pronto para enviar";
      case "uploading":
      case "processing":
        return "Ancorando na Blockchain...";
      case "verified":
        return "Emitido e Seguro";
      case "error":
        return "Erro na gravação";
    }
  };

  const baixarJSON = (jsonCredential: any, studentRa: string) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(jsonCredential, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `vc_diploma_${studentRa || "aluno"}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const copiarLinkLinkIPFS = (link: string) => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Upload className="h-5 w-5 text-primary" />
          Emissão de Diploma (Blockchain & IPFS)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-primary" /> Aluno
            </label>
            <select
              value={ra}
              onChange={(e) => handleStudentChange(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value="">Selecione um aluno</option>
              {students.map((aluno) => (
                <option key={aluno.id} value={String(aluno.ra)}>
                  {aluno.fullName} - {aluno.ra}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-primary" /> Curso
            </label>
            <input
              type="text"
              placeholder="Ex: Ciência da Computação"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Hash className="h-4 w-4 text-primary" /> Registro Acadêmico
            </label>
            <input
              type="text"
              placeholder="Ex: 123456"
              value={ra}
              onChange={(e) => setRa(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              readOnly
            />
          </div>
        </div>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative flex min-h-50 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
            isDragging
              ? "border-primary bg-primary/10"
              : "border-border bg-secondary/30 hover:border-primary/50 hover:bg-secondary/50"
          }`}
        >
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileSelect}
            className="absolute inset-0 cursor-pointer opacity-0"
            ref={fileInputRef}
          />
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
              <Upload className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">
                Arraste e solte um arquivo PDF aqui
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                ou clique para selecionar
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Apenas arquivos PDF são aceitos
            </p>
          </div>
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground">
              Fila de Emissão
            </h4>
            <div className="space-y-2">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="flex flex-col rounded-lg border border-border bg-secondary/50 p-4 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                        <FileText className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {file.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{file.size}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(file.status)}
                        <span className={`text-xs ${file.status === 'verified' ? 'text-emerald-500 font-medium' : 'text-muted-foreground'}`}>
                          {getStatusText(file.status)}
                        </span>
                      </div>
                      {file.status !== "uploading" && file.status !== "processing" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => removeFile(file.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {file.status === "verified" && (
                    <div className="pt-3 border-t border-border/60 space-y-4 animation-fade-in">
                      
                      <div className="flex flex-col items-center gap-4 bg-primary/5 border border-primary/20 p-4 rounded-lg">
                        <div className="bg-white p-3 rounded-md shadow-sm">
                          <QRCodeSVG 
                            value={JSON.stringify(file.credentialObject || {})} 
                            size={320}
                            level="M" 
                          />
                        </div>
                        <div className="space-y-2 text-center">
                          <h4 className="text-sm font-bold text-foreground flex items-center justify-center gap-2">
                            <QrCode className="h-4 w-4 text-primary" />
                            Transferir para UniChain Wallet
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            Peça para o aluno <b>{studentName}</b> abrir o aplicativo da carteira no celular e escanear este código para salvar a credencial offline automaticamente.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-background/50 p-3 rounded-md border border-border/40">
                        <div>
                          <span className="text-muted-foreground block font-medium mb-0.5">Transação:</span>
                          <span className="font-mono text-xs block truncate text-primary">
                            {file.txHash || "0xe099a82c422874f759f5...fcdb"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block font-medium mb-0.5">ID de Armazenamento (CID):</span>
                          <span className="font-mono text-xs block truncate text-primary">
                            {file.ipfsLink?.split('/').pop() || "QmwWc7JaTPqbBAM8k...ayzLx"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex items-center gap-2 h-9"
                          onClick={() => baixarJSON(file.credentialObject, ra)}
                        >
                          <Download className="h-4 w-4 text-primary" />
                          Baixar Credencial JSON
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          className="flex items-center gap-2 h-9"
                          onClick={() => file.ipfsLink && copiarLinkLinkIPFS(file.ipfsLink)}
                        >
                          <Copy className="h-4 w-4 text-primary" />
                          {copied ? "Copiado!" : "Copiar Link IPFS"}
                        </Button>

                        {file.ipfsLink && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="flex items-center gap-2 h-9 text-muted-foreground hover:text-foreground ml-auto"
                            asChild
                          >
                            <a href={file.ipfsLink} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-4 w-4" />
                              Abrir no IPFS
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            disabled={
              files.length === 0 ||
              files.some(
                (f) =>
                  f.status === "uploading" ||
                  f.status === "processing"
              )
            }
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handleEmitirDiplomas}
          >
            Emitir Diplomas na Blockchain
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}