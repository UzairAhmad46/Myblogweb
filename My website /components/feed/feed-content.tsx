"use client"

import { useState } from "react"
import { CreatePost } from "./create-post"
import { PostCard } from "./post-card"
import type { Post } from "@/lib/types"
import { Card } from "@/components/ui/card"
import { Users } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface FeedContentProps {
  initialPosts: Post[]
  currentUserId?: string
  isAuthenticated: boolean
}

export function FeedContent({ initialPosts, currentUserId, isAuthenticated }: FeedContentProps) {
  const [posts, setPosts] = useState<Post[]>(initialPosts)

  const handleNewPost = (newPost: Post) => {
    setPosts([newPost, ...posts])
  }

  const handleDeletePost = (postId: string) => {
    setPosts(posts.filter(p => p.id !== postId))
  }

  const handleUpdatePost = (updatedPost: Post) => {
    setPosts(posts.map(p => p.id === updatedPost.id ? updatedPost : p))
  }

  return (
    <div className="space-y-6">
      {isAuthenticated ? (
        <CreatePost onPostCreated={handleNewPost} />
      ) : (
        <Card className="p-6 text-center">
          <p className="text-muted-foreground mb-4">Sign in to share your thoughts with the community</p>
          <Link href="/auth/login">
            <Button>Sign in to Post</Button>
          </Link>
        </Card>
      )}

      {posts.length > 0 ? (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard 
              key={post.id} 
              post={post} 
              currentUserId={currentUserId}
              onDelete={handleDeletePost}
              onUpdate={handleUpdatePost}
            />
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
          <p className="text-muted-foreground">
            {isAuthenticated 
              ? "Be the first to share something!"
              : "Sign in to be the first to post!"}
          </p>
        </Card>
      )}
    </div>
  )
}
