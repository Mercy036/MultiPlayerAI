import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "mock-client-id",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "mock-client-secret",
    }),
    // Providing a mock fallback so we can test the UI without valid Google credentials
    CredentialsProvider({
      name: "Mock Login (Dev Only)",
      credentials: {
        name: { label: "Name", type: "text", placeholder: "Your Name" },
      },
      async authorize(credentials) {
        if (credentials?.name) {
          return { id: "mock-id-123", name: credentials.name, email: `${credentials.name.replace(/\s+/g, '').toLowerCase()}@trustmebro.dev` };
        }
        return null;
      },
    }),
  ],
  pages: {
    signIn: "/", // We will build a custom sign-in UI on the homepage
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as any).id = token.sub;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "fallback_secret_for_dev_mode_only",
});

export { handler as GET, handler as POST };
