import { notFound } from "next/navigation"
import Link from "next/link"
import { Calendar, MapPin, LinkIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import type { Profile, Post } from "@/lib/types"

async function getProfile(username: string): Promise<Profile | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .single()
  
  return data
}

async function getUserPosts(userId: string): Promise<Post[]> {
  const supabase = await createClient()
  const { data: posts } = await supabase
    .from('posts')
    .select('*, user:profiles(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (!posts) return []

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

async function getUserStats(userId: string) {
  const supabase = await createClient()
  
  const [postsCount, likesReceived] = await Promise.all([
    supabase.from('posts').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('likes')
      .select('posts!inner(user_id)', { count: 'exact', head: true })
      .eq('posts.user_id', userId),
  ])

  return {
    posts: postsCount.count || 0,
    likes: likesReceived.count || 0,
  }
}

async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const profile = await getProfile(username)
  
  if (!profile) {
    return { title: 'User Not Found' }
  }

  return {
    title: `${profile.full_name || profile.username} | Uzair Ahmad`,
    description: profile.bio || `Check out ${profile.username}'s profile`,
  }
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const [profile, currentUser] = await Promise.all([
    getProfile(username),
    getCurrentUser(),
  ])

  if (!profile) {
    notFound()
  }

  const [posts, stats] = await Promise.all([
    getUserPosts(profile.id),
    getUserStats(profile.id),
  ])

  const isOwnProfile = currentUser?.id === profile.id

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Profile Header */}
        <section className="border-b bg-secondary/30">
          <div className="container mx-auto px-4 py-12">
            <div className="max-w-3xl mx-auto">
              <div className="flex flex-col sm:flex-row items-start gap-6">
                <Avatar className="h-24 w-24 sm:h-32 sm:w-32">
                  <AvatarImage src={profile.avatar_url || undefined} />
                  <AvatarFallback className="text-3xl">
                    {profile.username.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
                    <div>
                      <h1 className="text-2xl font-bold">
                        {profile.full_name || profile.username}
                      </h1>
                      <p className="text-muted-foreground">@{profile.username}</p>
                    </div>
                    {isOwnProfile && (
                      <Link href="/dashboard" className="sm:ml-auto">
                        <Button variant="outline">Edit Profile</Button>
                      </Link>
                    )}
                  </div>
                  
                  {profile.bio && (
                    <p className="text-muted-foreground mb-4">{profile.bio}</p>
                  )}
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Joined {formatDate(profile.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="flex gap-6 mt-6 pt-6 border-t">
                <div>
                  <span className="font-bold text-lg">{stats.posts}</span>
                  <span className="text-muted-foreground ml-1">posts</span>
                </div>
                <div>
                  <span className="font-bold text-lg">{stats.likes}</span>
                  <span className="text-muted-foreground ml-1">likes received</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Posts */}
        <section className="py-8">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-xl font-semibold mb-6">Posts</h2>
            
            {posts.length > 0 ? (
              <div className="space-y-4">
                {posts.map((post) => (
                  <Card key={post.id}>
                    <CardContent className="pt-6">
                      <p className="whitespace-pre-wrap mb-4">{post.content}</p>
                      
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
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{post.likes_count} likes</span>
                        <span>{post.comments_count} comments</span>
                        <span className="ml-auto">
                          {new Date(post.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center">
                <p className="text-muted-foreground">
                  {isOwnProfile 
                    ? "You haven't posted anything yet. Share your first post!"
                    : "This user hasn't posted anything yet."}
                </p>
                {isOwnProfile && (
                  <Link href="/feed" className="mt-4 inline-block">
                    <Button>Create your first post</Button>
                  </Link>
                )}
              </Card>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
