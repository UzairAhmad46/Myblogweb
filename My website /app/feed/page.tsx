import { redirect } from "next/navigation"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import { FeedContent } from "@/components/feed/feed-content"
import type { Post } from "@/lib/types"

async function getPosts(): Promise<Post[]> {
  const supabase = await createClient()
  
  const { data: posts } = await supabase
    .from('posts')
    .select('*, user:profiles(*)')
    .order('created_at', { ascending: false })

  if (!posts) return []

  // Get likes and comments counts
  const postsWithCounts = await Promise.all(
    posts.map(async (post) => {
      const [likesResult, commentsResult] = await Promise.all([
        supabase.from('likes').select('*', { count: 'exact', head: true }).eq('post_id', post.id),
        supabase.from('comments').select('*', { count: 'exact', head: true }).eq('post_id', post.id),
      ])

      return {
        ...post,
        likes_count: likesResult.count || 0,
        comments_count: commentsResult.count || 0,
      }
    })
  )

  return postsWithCounts
}

async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export default async function FeedPage() {
  const [posts, currentUser] = await Promise.all([
    getPosts(),
    getCurrentUser(),
  ])

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-8">
        <div className="container mx-auto px-4 max-w-2xl">
          <h1 className="text-2xl font-bold mb-6">Community Feed</h1>
          <FeedContent 
            initialPosts={posts} 
            currentUserId={currentUser?.id}
            isAuthenticated={!!currentUser}
          />
        </div>
      </main>

      <Footer />
    </div>
  )
}
