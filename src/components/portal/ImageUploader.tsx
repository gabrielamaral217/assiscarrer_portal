import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "project-images";
const MAX_BYTES = 10 * 1024 * 1024;

/** Envia imagens para o bucket público `project-images` e devolve as URLs públicas. */
export function ImageUploader({
  value,
  onChange,
  multiple = true,
  rotulo = "Adicionar imagens",
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  multiple?: boolean;
  rotulo?: string;
}) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Quando o formulário que usa o uploader esvazia a lista (publicou ou cancelou),
  // o aviso de arquivos recusados no envio anterior deixa de valer.
  useEffect(() => {
    if (value.length === 0) setErro(null);
  }, [value.length]);

  async function enviar(files: FileList | null) {
    if (!files || files.length === 0) return;
    setOcupado(true);
    setErro(null);
    try {
      const enviadas: string[] = [];
      const falhas: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          falhas.push(`${file.name}: o arquivo não é uma imagem`);
          continue;
        }
        if (file.size > MAX_BYTES) {
          falhas.push(`${file.name}: a imagem passa de 10 MB`);
          continue;
        }
        const partes = file.name.split(".");
        const ext = (partes.length > 1 ? partes[partes.length - 1] : "").toLowerCase() || "jpg";
        const caminho = `${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(caminho, file, { upsert: false });
        if (error) {
          falhas.push(`${file.name}: ${error.message}`);
          continue;
        }
        enviadas.push(supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl);
      }
      if (falhas.length > 0) {
        const msg = `Não foi possível enviar ${falhas.join("; ")}`;
        setErro(msg);
        toast.error(msg);
      }
      if (enviadas.length > 0) onChange(multiple ? [...value, ...enviadas] : enviadas.slice(0, 1));
    } finally {
      setOcupado(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {value.map((url) => (
          <div key={url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-border">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label="Remover imagem"
              onClick={() => onChange(value.filter((u) => u !== url))}
              className="absolute right-0.5 top-0.5 rounded-full bg-black/50 p-0.5 text-white"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={ocupado}
          className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-input text-muted-foreground hover:border-brand-terracota hover:text-brand-terracota disabled:opacity-60"
        >
          {ocupado ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
          <span className="text-[10px] leading-tight">{ocupado ? "Enviando" : rotulo}</span>
        </button>
      </div>
      {erro && (
        <p role="alert" className="mt-1.5 text-xs text-destructive">
          {erro}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(e) => enviar(e.target.files)}
      />
    </div>
  );
}
