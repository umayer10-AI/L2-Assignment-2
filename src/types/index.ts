export type Role = "attendee" | "organizer";

export interface AuthUser {
  id: number;
  role: Role;
}


export interface ISignUp {
  name: string;
  email: string;
  password: string;
  role?: string;
}

export interface ILogin {
  email: string;
  password: string;
}