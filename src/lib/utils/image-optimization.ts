/**
 * Otimiza uma imagem antes do upload (resize + compressão)
 */
export async function optimizeImage(file: File, maxSide: number = 1200): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width <= 0 || height <= 0) {
            return reject(new Error("Imagem com dimensões inválidas (0 pixels)"));
          }

          // Calcula novas dimensões mantendo o aspect ratio
          if (width > height) {
            if (width > maxSide) {
              height *= maxSide / width;
              width = maxSide;
            }
          } else {
            if (height > maxSide) {
              width *= maxSide / height;
              height = maxSide;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Não foi possível obter contexto 2D do Canvas"));

          // Desenha e comprime (0.8 qualidade para balanço ideal entre peso e fidelidade)
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Falha ao gerar blob da imagem otimizada"));
              }
            },
            "image/jpeg",
            0.8
          );
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error("Erro ao carregar imagem para otimização"));
    };
    reader.onerror = () => reject(new Error("Erro ao ler arquivo de imagem"));
  });
}
