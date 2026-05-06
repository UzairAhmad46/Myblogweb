"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Loader2, Send, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { createClient } from "@/lib/supabase/client"
import type { Comment } from "@/lib/types"

interface CommentSectionProps {
  postId: string
  currentUserId?: string
  onCommentAdded: () => void
  onCommentDeleted: () => void
}

function formatDate(date: string) {
  const now = new Date()
  const commentDate = new Date(date)
  const diff = now.getTime() - commentDate.getTime()
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m`
  if (hours < 24) return `${hours}h`
  if (days < 7) return `${days}d`
  
  return commentDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export function CommentSection({ 
  postId, 
  currentUserId, 
  onCommentAdded,
  onCommentDeleted 
}: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    fetchComments()
  }, [postId])

  const fetchComments = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('comments')
      .select('*, user:profiles(*)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
    
    setComments(data || [])
    setLoading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || !currentUserId || submitting) return

    setSubmitting(true)

    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          content: newComment.trim(),
          post_id: postId,
          user_id: currentUserId,
        })
        .select('*, user:profiles(*)')
        .single()

      if (error) throw error

      setComments([...comments, data])
      setNewComment("")
      onCommentAdded()
    } catch (error) {
      console.error('Error adding comment:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    try {
      await supabase.from('comments').delete().eq('id', commentId)
      setComments(comments.filter(c => c.id !== commentId))
      onCommentDeleted()
    } catch (error) {
      console.error('Error deleting comment:', error)
    }
  }

  return (
    <div className="mt-4 pt-4 border-t space-y-4">
      {/* Comment Form */}
      {currentUserId ? (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            placeholder="Write a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            disabled={submitting}
          />
          <Button 
            type="submit" 
            size="icon"
            disabled={!newComment.trim() || submitting}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-2">
          <Link href="/auth/login" className="text-primary hover:underline">
            Sign in
          </Link>{" "}
          to comment
        </p>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : comments.length > 0 ? (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-2 group">
              <Link href={`/profile/${comment.user?.username}`}>
                <Avatar className="h-8 w-8">
                  <AvatarImage src={comment.user?.avatar_url || undefined} />
                  <AvatarFallback className="text-xs">
                    {comment.user?.username?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </Link>
              <div className="flex-1">
                <div className="bg-secondary rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Link 
                      href={`/profile/${comment.user?.username}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {comment.user?.username || 'Anonymous'}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(comment.created_at)}
                    </span>
                  </div>
                  <p className="text-sm mt-1">{comment.content}</p>
                </div>
              </div>
              {currentUserId === comment.user_id && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleDelete(comment.id)}
                >
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-2">
          No comments yet
        </p>
      )}
    </div>
  )
}
