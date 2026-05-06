"use client"

import { useState, useRef } from "react"
import { ImagePlus, Loader2, Video, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { createClient } from "@/lib/supabase/client"
import type { Post } from "@/lib/types"

interface CreatePostProps {
  onPostCreated: (post: Post) => void
}

export function CreatePost({ onPostCreated }: CreatePostProps) {
  const [content, setContent] = useState("")
  const [loading, setLoading] = useState(false)
  const [mediaFiles, setMediaFiles] = useState<{ file: File; preview: string; type: string }[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    files.forEach(file => {
      if (mediaFiles.length >= 4) return
      
      const isImage = file.type.startsWith('image/')
      const isVideo = file.type.startsWith('video/')
      
      if (!isImage && !isVideo) return

      const preview = URL.createObjectURL(file)
      setMediaFiles(prev => [...prev, { file, preview, type: isImage ? 'image' : 'video' }])
    })

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeMedia = (index: number) => {
    setMediaFiles(prev => {
      URL.revokeObjectURL(prev[index].preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() && mediaFiles.length === 0) return

    setLoading(true)

    try {
      // Upload media files to Vercel Blob
      const mediaUrls: string[] = []
      const mediaTypes: string[] = []

      for (const media of mediaFiles) {
        const formData = new FormData()
        formData.append('file', media.file)

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        if (response.ok) {
          const { url } = await response.json()
          mediaUrls.push(url)
          mediaTypes.push(media.type)
        }
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Create post
      const { data: post, error } = await supabase
        .from('posts')
        .insert({
          content: content.trim(),
          media_urls: mediaUrls,
          media_types: mediaTypes,
          user_id: user.id,
        })
        .select('*, user:profiles(*)')
        .single()

      if (error) throw error

      onPostCreated({
        ...post,
        likes_count: 0,
        comments_count: 0,
      })

      setContent("")
      setMediaFiles([])
    } catch (error) {
      console.error('Error creating post:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            placeholder="What's on your mind?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[100px] resize-none"
          />

          {/* Media Previews */}
          {mediaFiles.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {mediaFiles.map((media, index) => (
                <div key={index} className="relative rounded-lg overflow-hidden">
                  {media.type === 'image' ? (
                    <img
                      src={media.preview}
                      alt="Preview"
                      className="w-full h-32 object-cover"
                    />
                  ) : (
                    <video
                      src={media.preview}
                      className="w-full h-32 object-cover"
                    />
                  )}
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-1 right-1 h-6 w-6"
                    onClick={() => removeMedia(index)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={mediaFiles.length >= 4}
              >
                <ImagePlus className="h-4 w-4 mr-2" />
                Photo
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={mediaFiles.length >= 4}
              >
                <Video className="h-4 w-4 mr-2" />
                Video
              </Button>
            </div>
            
            <Button 
              type="submit" 
              disabled={loading || (!content.trim() && mediaFiles.length === 0)}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Posting...
                </>
              ) : (
                'Post'
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
