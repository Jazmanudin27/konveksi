// src/utils/imageUpload.js
// Helper kompresi & konversi gambar (resize otomatis ke maks 720px JPEG) sebelum dikirim ke API.

export function compressImageFileToDataUrl(file, { maxSize = 720, quality = 0.78 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('File gambar tidak dipilih.'));
      return;
    }
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('Format file harus berupa gambar (JPG, PNG, WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gambar rusak atau tidak didukung.'));
      img.onload = () => {
        try {
          let { width, height } = img;
          if (!width || !height) {
            reject(new Error('Dimensi gambar tidak valid.'));
            return;
          }

          if (width > maxSize || height > maxSize) {
            if (width >= height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas browser tidak tersedia.'));
            return;
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Gagal mengompres gambar.'));
        }
      };
      img.src = ev.target?.result;
    };
    reader.readAsDataURL(file);
  });
}
