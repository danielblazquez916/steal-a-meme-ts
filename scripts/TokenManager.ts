
// I can't remember why I did this, but it looks kinda cool ig (generic types are always the best, right??)
export type Token<T> = {
  data: T,
  action: 'pending_sell' | 'pending_input'
}

class TokenManager {
  private tokens = new Map<string, unknown>();

  create<T>(token_id: string, token_data: Token<T>) {
    if (this.tokens.has(token_id)) {
      console.warn(`El token ${token_id} ya existe`);
      return;
    }
    this.tokens.set(token_id, token_data);
    return this.tokens.get(token_id) as Token<T>;
  }

  get<T>(token_id: string): Token<T> | undefined {
    const token = this.tokens.get(token_id);
    return token as Token<T> | undefined;
  }

  delete(token_id: string) {
    this.tokens.delete(token_id);
  }
}

export const tokenManager = new TokenManager();