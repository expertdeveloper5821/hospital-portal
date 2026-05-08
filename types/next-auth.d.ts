import { DefaultSession } from "next-auth";
import { UserRoleType } from "@/models/User";

declare module "next-auth" {
  interface Session {
    user: {
      userId: string;
      role: UserRoleType;
    } & DefaultSession["user"];
  }

  interface User {
    userId: string;
    role: UserRoleType;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: string;
    role: UserRoleType;
  }
}
