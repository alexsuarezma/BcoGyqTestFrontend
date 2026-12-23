export interface LoginInput {
  userNameOrEmail: string;
  password: string;
}

export interface LoginResult {
  accessToken: string;
  expiresInSeconds: number;
  user: { id: number; userName: string; fullName: string; roles: string[] };
}
