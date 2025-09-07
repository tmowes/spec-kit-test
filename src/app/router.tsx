import { createRootRoute, createRoute, createRouter, Outlet } from '@tanstack/react-router'
import './globals.css'

const rootRoute = createRootRoute({
  component: () => (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Photo Album Organizer</title>
      </head>
      <body>
        <div id="root">
          <Outlet />
        </div>
      </body>
    </html>
  ),
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => (
    <div className="container mx-auto p-4">
      <h1 className="mb-8 text-center font-bold text-3xl">Photo Album Organizer</h1>
      <p className="text-center text-muted-foreground">
        Welcome to your photo album organizer. Create albums, organize photos, and enjoy your
        memories.
      </p>
    </div>
  ),
})

const routeTree = rootRoute.addChildren([indexRoute])

export const router = createRouter({
  routeTree,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
