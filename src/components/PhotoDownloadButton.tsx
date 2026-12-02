import { useEffect, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deliverFile, photoFilename } from "@/lib/download";

type Props = { url: string; name: string };

export function PhotoDownloadButton({ url, name }: Props) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setBlob(null);
    setFailed(false);
    void (async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Foto indisponível.");
        const file = await response.blob();
        if (alive) setBlob(file);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [url]);

  const download = async () => {
    if (blob) {
      void deliverFile(blob, photoFilename(name, blob.type));
      return;
    }
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Foto indisponível.");
      const file = await response.blob();
      setBlob(file);
      await deliverFile(file, photoFilename(name, file.type));
    } catch {
      setFailed(true);
    }
  };

  return (
    <Button
      variant="outline"
      disabled={!blob && failed}
      aria-label={`Baixar foto de ${name}`}
      onClick={() => void download()}
    >
      {blob ? <Download /> : <LoaderCircle className="animate-spin" />}
      {blob ? "Baixar foto" : "Preparando foto…"}
    </Button>
  );
}
