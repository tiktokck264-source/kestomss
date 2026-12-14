import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthError, Session, User } from '@supabase/supabase-js';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly sessionState = signal<Session | null>(null);
  private readonly loadingState = signal(true);

  readonly session = this.sessionState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly user = computed<User | null>(() => this.sessionState()?.user ?? null);
  readonly isAuthenticated = computed(() => this.user() !== null);

  constructor() {
    void this.restoreSession();
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.sessionState.set(session);
      this.loadingState.set(false);
    });
  }

  async signUp(email: string, password: string, fullName: string): Promise<void> {
    const { error } = await this.supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    this.throwIfError(error);
  }

  async signIn(email: string, password: string): Promise<void> {
    const { error } = await this.supabase.auth.signInWithPassword({ email, password });
    this.throwIfError(error);
  }

  async signOut(): Promise<void> {
    const { error } = await this.supabase.auth.signOut();
    this.throwIfError(error);
  }

  async resetPassword(email: string): Promise<void> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email);
    this.throwIfError(error);
  }

  private async restoreSession(): Promise<void> {
    const { data, error } = await this.supabase.auth.getSession();
    if (!error) this.sessionState.set(data.session);
    this.loadingState.set(false);
  }

  private throwIfError(error: AuthError | null): void {
    if (error) throw error;
  }
}
