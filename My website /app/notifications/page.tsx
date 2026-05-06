import { redirect } from "next/navigation"
import Link from "next/link"
import { Bell, Check, Heart, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import type { Notification } from "@/lib/types"

async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

async function getNotifications(userId: string): Promise<Notification[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('notifications')
    .select('*, actor:profiles!notifications_actor_id_fkey(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)
  
  return data || []
}

function formatDate(date: string) {
  const now = new Date()
  const notifDate = new Date(date)
  const diff = now.getTime() - notifDate.getTime()
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  
  return notifDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export default async function NotificationsPage() {
  const user = await getCurrentUser()
  
  if (!user) {
    redirect('/auth/login')
  }

  const notifications = await getNotifications(user.id)

  // Mark all as read
  const supabase = await createClient()
  await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', user.id)
    .eq('read', false)

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 py-8">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold">Notifications</h1>
          </div>
          
          {notifications.length > 0 ? (
            <Card>
              <CardContent className="divide-y p-0">
                {notifications.map((notification) => (
                  <Link
                    key={notification.id}
                    href="/feed"
                    className={`flex items-start gap-4 p-4 hover:bg-secondary/50 transition-colors ${
                      !notification.read ? 'bg-primary/5' : ''
                    }`}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={notification.actor?.avatar_url || undefined} />
                      <AvatarFallback>
                        {notification.actor?.username?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2">
                        <div className={`p-1.5 rounded-full ${
                          notification.type === 'like' 
                            ? 'bg-red-100 text-red-500 dark:bg-red-900/30' 
                            : 'bg-blue-100 text-blue-500 dark:bg-blue-900/30'
                        }`}>
                          {notification.type === 'like' ? (
                            <Heart className="h-3 w-3" />
                          ) : (
                            <MessageCircle className="h-3 w-3" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm">
                            <span className="font-medium">
                              {notification.actor?.full_name || notification.actor?.username || 'Someone'}
                            </span>
                            {' '}
                            {notification.type === 'like' 
                              ? 'liked your post'
                              : 'commented on your post'}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDate(notification.created_at)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {!notification.read && (
                      <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                    )}
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : (
            <Card className="p-12 text-center">
              <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No notifications</h3>
              <p className="text-muted-foreground">
                When someone likes or comments on your posts, you&apos;ll see it here.
              </p>
            </Card>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
