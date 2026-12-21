import { useRef, useState } from 'react'
import { ImagePlus, Star, X } from 'lucide-react'

interface PhotoUploaderProps {
  id: string
  photos: string[]
  onChange: (photos: string[]) => void
  max?: number
  /** Error shown from outside, e.g. "add at least one photo" on submit. */
  error?: string | null
}

const MAX_BYTES = 5 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_EDGE = 1200

/**
 * Shrinks a photo to at most 1200 px and returns it as a JPEG data URL, small
 * enough to be saved in localStorage with the listing (survives a reload).
 */
export async function toStoredPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.fillStyle = '#FFFFFF' // transparent PNG areas become white in JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.8)
}

/** Photo picker for a furniture listing: the first photo is the cover. */
export function PhotoUploader({ id, photos, onChange, max = 5, error }: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  async function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    const room = max - photos.length
    if (room <= 0) {
      setLocalError(`${max} photos maximum.`)
      return
    }
    const files = Array.from(list)
    const valid = files.filter((f) => ACCEPTED.includes(f.type) && f.size <= MAX_BYTES)
    const converted = await Promise.allSettled(valid.slice(0, room).map(toStoredPhoto))
    const added = converted.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))

    if (valid.length < files.length || added.length < Math.min(valid.length, room)) {
      setLocalError('Certaines photos ont été ignorées : JPG, PNG ou WebP de 5 Mo maximum.')
    } else if (valid.length > room) {
      setLocalError(`${max} photos maximum : les photos en trop ont été ignorées.`)
    } else {
      setLocalError(null)
    }
    if (added.length) onChange([...photos, ...added])
  }

  function remove(index: number) {
    // No revokeObjectURL here: in edit mode the photo may still belong to the
    // saved listing if the carpenter leaves without saving.
    setLocalError(null)
    onChange(photos.filter((_, i) => i !== index))
  }

  function makeCover(index: number) {
    if (index === 0) return
    const next = [...photos]
    const [picked] = next.splice(index, 1)
    onChange([picked, ...next])
  }

  const shownError = error ?? localError

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label htmlFor={id} className="block text-[13.5px] font-semibold text-[#4B2F13]">
          Photos du meuble
        </label>
        <span className="text-[12.5px] text-[#7A6650]">
          {photos.length}/{max}
        </span>
      </div>

      {photos.length < max && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            addFiles(e.dataTransfer.files)
          }}
          className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed px-4 py-8 text-center transition-colors ${
            dragOver
              ? 'border-[#A5601A] bg-[#FCF6EC]'
              : shownError && photos.length === 0
                ? 'border-[#9B2C24] bg-[#FDF5F4]'
                : 'border-[#DECBB3] bg-[#FBF8F3] hover:border-[#A5601A] hover:bg-[#FCF6EC]'
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F6E7D1] text-[#A5601A]">
            <ImagePlus className="h-6 w-6" />
          </span>
          <span className="mt-3 text-[14.5px] font-semibold text-[#4B2F13]">
            Ajouter des photos
          </span>
          <span className="mt-1 text-[12.5px] text-[#7A6650]">
            Cliquez ou glissez vos photos ici · JPG, PNG ou WebP · 5 Mo maximum
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        id={id}
        type="file"
        multiple
        accept={ACCEPTED.join(',')}
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ''
        }}
        className="hidden"
      />

      {shownError && (
        <p role="alert" className="mt-2 text-[12.5px] font-semibold text-[#9B2C24]">
          {shownError}
        </p>
      )}

      {photos.length > 0 && (
        <>
          <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {photos.map((url, index) => (
              <li
                key={url}
                className={`group relative aspect-square overflow-hidden rounded-[12px] border-2 ${
                  index === 0 ? 'border-[#A5601A]' : 'border-transparent'
                }`}
              >
                <img src={url} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />
                {index === 0 ? (
                  <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-[#A5601A] px-2 py-0.5 text-[10.5px] font-bold text-white">
                    <Star className="h-3 w-3 fill-white" />
                    Principale
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(index)}
                    className="absolute bottom-1.5 left-1.5 cursor-pointer rounded-full bg-white/90 px-2 py-0.5 text-[10.5px] font-semibold text-[#4B2F13] hover:bg-white"
                  >
                    Mettre en principale
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label={`Retirer la photo ${index + 1}`}
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#2C1A09]/70 text-white hover:bg-[#9B2C24]"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12.5px] text-[#7A6650]">
            La photo principale est celle que les clients voient en premier dans le catalogue.
          </p>
        </>
      )}
    </div>
  )
}
