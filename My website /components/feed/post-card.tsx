"use client"

import { useState } from "react"
import Link from "next/link"
import { Heart, MessageCircle, MoreHorizontal, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { createClient } from "@/lib/supabase/client"
import type { Post } from "@/lib/types"
import { CommentSection } from "./comment-section"

interface PostCardProps {
  post: Post
  currentUserId?: string
  onDelete: (postId: string) => void
  onUpdate: (post: Post) => void
}

function formatDate(date: string) {
  const now = new Date()
  const postDate = new Date(date)
  const diff = now.getTime() - postDate.getTime()
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  
  return postDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export function PostCard({ post, currentUserId, onDelete, onUpdate }: PostCardProps) {
  const [isLiked, setIsLiked] = useState(false)
  const [likesCount, setLikesCount] = useState(post.likes_count || 0)
  const [commentsCount, setCommentsCount] = useState(post.comments_count || 0)
  const [showComments, setShowComments] = useState(false)
  const [likeLoading, setLikeLoading] = useState(false)
  const supabase = createClient()

  // Check if user has liked this post on mount
  useState(() => {
    if (currentUserId) {
      supabase
        .from('likes')
        .select('id')
        .eq('post_id', post.id)
        .eq('user_id', currentUserId)
        .single()
        .then(({ data }) => {
          if (data) setIsLiked(true)
        })
    }
  })

  const handleLike = async () => {
    if (!currentUserId || likeLoading) return

    setLikeLoading(true)

    try {
      if (isLiked) {
        await supabase
          .from('likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', currentUserId)
        
        setIsLiked(false)
        setLikesCount(prev => Math.max(0, prev - 1))
      } else {
        await supabase
          .from('likes')
          .insert({ post_id: post.id, user_id: currentUserId })
        
        setIsLiked(true)
        setLikesCount(prev => prev + 1)
      }
    } catch (error) {
      console.error('Error toggling like:', error)
    } finally {
      setLikeLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!currentUserId || currentUserId !== post.user_id) return

    try {
      await supabase.from('posts').delete().eq('id', post.id)
      onDelete(post.id)
    } catch (error) {
      console.error('Error deleting post:', error)
    }
  }

  const isOwner = currentUserId === post.user_id

  return (
    <Card>
      <CardContent className="pt-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <Link href={`/profile/${post.user?.username}`}>
              <Avatar className="h-10 w-10">
                <AvatarImage src={post.user?.avatar_url || undefined} />
                <AvatarFallback>
                  {post.user?.username?.charAt(0).toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div>
              <Link 
                href={`/profile/${post.user?.username}`}
                className="font-medium hover:underline"
              >
                {post.user?.full_name || post.user?.username || 'Anonymous'}
              </Link>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Link 
                  href={`/profile/${post.user?.username}`}
                  className="hover:underline"
                >
                  @{post.user?.username}
                </Link>
                <span>·</span>
                <span>{formatDate(post.created_at)}</span>
              </div>
            </div>
          </div>

          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem 
                  onClick={handleDelete}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Content */}
        <p className="whitespace-pre-wrap mb-4">{post.content}</p>

        {/* Media */}
        {post.media_urls && post.media_urls.length > 0 && (
          <div className={`grid gap-2 mb-4 ${
            post.media_urls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}>
            {post.media_urls.map((url, index) => (
              <div key={index} className="rounded-lg overflow-hidden">
                {post.media_types?.[index] === 'video' ? (
                  <video
                    src={url}
                    controls
                    className="w-full max-h-96 object-contain bg-secondary"
                  />
                ) : (
                  <img
                    src={url}
                    alt=""
                    className="w-full max-h-96 object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-4 border-t pt-4">
          <Button
            variant="ghost"
            size="sm"
            className={`gap-2 ${isLiked ? 'text-red-500' : ''}`}
            onClick={handleLike}
            disabled={!currentUserId || likeLoading}
          >
            <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={() => setShowComments(!showComments)}
          >
            <MessageCircle className="h-4 w-4" />
            <span>{commentsCount}</span>
          </Button>
        </div>

        {/* Comments */}
        {showComments && (
          <CommentSection
            postId={post.id}
            currentUserId={currentUserId}
            onCommentAdded={() => setCommentsCount(prev => prev + 1)}
            onCommentDeleted={() => setCommentsCount(prev => Math.max(0, prev - 1))}
          />
        )}
      </CardContent>
    </Card>
  )
}
