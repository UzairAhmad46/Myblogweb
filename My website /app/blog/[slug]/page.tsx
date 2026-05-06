import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Calendar, Clock, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import { parseAndHighlightContent } from "@/lib/highlight"
import type { Blog } from "@/lib/types"

async function getBlog(slug: string): Promise<Blog | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('blogs')
    .select('*, author:profiles(*)')
    .eq('slug', slug)
    .eq('published', true)
    .single()
  
  return data
}

async function getRelatedBlogs(currentId: string, tags: string[]): Promise<Blog[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('blogs')
    .select('id, title, slug, excerpt, created_at, reading_time, tags')
    .eq('published', true)
    .neq('id', currentId)
    .overlaps('tags', tags)
    .limit(3)
  
  return data || []
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const blog = await getBlog(slug)
  
  if (!blog) {
    return { title: 'Article Not Found' }
  }

  return {
    title: `${blog.title} | Uzair Ahmad`,
    description: blog.excerpt || blog.title,
    openGraph: {
      title: blog.title,
      description: blog.excerpt || blog.title,
      images: blog.cover_image ? [blog.cover_image] : undefined,
    },
  }
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const blog = await getBlog(slug)

  if (!blog) {
    notFound()
  }

  const [content, relatedBlogs] = await Promise.all([
    parseAndHighlightContent(blog.content),
    getRelatedBlogs(blog.id, blog.tags),
  ])

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Header */}
        <section className="border-b bg-secondary/30 py-12 md:py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <Link href="/blog">
                <Button variant="ghost" size="sm" className="mb-6 gap-2 -ml-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Blog
                </Button>
              </Link>
              
              <div className="flex flex-wrap gap-2 mb-4">
                {blog.tags.map((tag) => (
                  <Link key={tag} href={`/blog?tag=${encodeURIComponent(tag)}`}>
                    <Badge variant="secondary">{tag}</Badge>
                  </Link>
                ))}
              </div>
              
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 text-balance">
                {blog.title}
              </h1>
              
              {blog.excerpt && (
                <p className="text-lg text-muted-foreground mb-6 text-pretty">
                  {blog.excerpt}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
                {blog.author && (
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={blog.author.avatar_url || undefined} />
                      <AvatarFallback>
                        {blog.author.username?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span>{blog.author.full_name || blog.author.username}</span>
                  </div>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatDate(blog.created_at)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {blog.reading_time} min read
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Cover Image */}
        {blog.cover_image && (
          <div className="border-b">
            <div className="container mx-auto px-4 py-8">
              <div className="max-w-4xl mx-auto">
                <img
                  src={blog.cover_image}
                  alt={blog.title}
                  className="w-full rounded-lg shadow-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <article className="py-12 md:py-16">
          <div className="container mx-auto px-4">
            <div 
              className="max-w-3xl mx-auto prose prose-neutral dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </div>
        </article>

        {/* Author Section */}
        {blog.author && (
          <section className="border-t py-12">
            <div className="container mx-auto px-4">
              <div className="max-w-3xl mx-auto">
                <div className="flex items-start gap-4 p-6 rounded-lg bg-secondary/30">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={blog.author.avatar_url || undefined} />
                    <AvatarFallback className="text-lg">
                      {blog.author.username?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Written by</span>
                    </div>
                    <h3 className="font-semibold text-lg">
                      {blog.author.full_name || blog.author.username}
                    </h3>
                    {blog.author.bio && (
                      <p className="text-muted-foreground mt-1">{blog.author.bio}</p>
                    )}
                    <Link href={`/profile/${blog.author.username}`}>
                      <Button variant="outline" size="sm" className="mt-3">
                        View Profile
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Related Articles */}
        {relatedBlogs.length > 0 && (
          <section className="border-t py-12 md:py-16 bg-secondary/20">
            <div className="container mx-auto px-4">
              <div className="max-w-5xl mx-auto">
                <h2 className="text-2xl font-bold mb-8">Related Articles</h2>
                <div className="grid gap-6 md:grid-cols-3">
                  {relatedBlogs.map((related) => (
                    <Link key={related.id} href={`/blog/${related.slug}`}>
                      <article className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow h-full">
                        <div className="flex flex-wrap gap-2 mb-3">
                          {related.tags.slice(0, 2).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                        <h3 className="font-semibold line-clamp-2 mb-2 hover:text-primary transition-colors">
                          {related.title}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {related.excerpt}
                        </p>
                        <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {related.reading_time} min read
                        </div>
                      </article>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
