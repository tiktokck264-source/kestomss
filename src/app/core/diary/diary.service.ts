import { Injectable, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { Assignment, Database, Grade, Lesson, Profile } from '../supabase/database.types';
import { SupabaseService } from '../supabase/supabase.service';

type AssignmentInsert = Database['public']['Tables']['assignments']['Insert'];
type LessonInsert = Database['public']['Tables']['lessons']['Insert'];
type GradeInsert = Database['public']['Tables']['grades']['Insert'];
type LessonUpdate = Database['public']['Tables']['lessons']['Update'];
type AssignmentUpdate = Database['public']['Tables']['assignments']['Update'];
type GradeUpdate = Database['public']['Tables']['grades']['Update'];

@Injectable({ providedIn: 'root' })
export class DiaryService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  async getProfile(): Promise<Profile | null> {
    const userId = this.requireUserId();
    const { data, error } = await this.supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error) throw error;
    return data;
  }

  async getLessons(from: Date, to: Date): Promise<Lesson[]> {
    const { data, error } = await this.supabase.from('lessons').select('*')
      .eq('user_id', this.requireUserId()).gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).order('starts_at');
    if (error) throw error;
    return data;
  }

  async addLesson(lesson: Omit<LessonInsert, 'user_id'>): Promise<Lesson> {
    const { data, error } = await this.supabase.from('lessons').insert({ ...lesson, user_id: this.requireUserId() }).select().single();
    if (error) throw error;
    return data;
  }

  async getAssignments(includeCompleted = true): Promise<Assignment[]> {
    let query = this.supabase.from('assignments').select('*').eq('user_id', this.requireUserId()).order('due_at', { nullsFirst: false });
    if (!includeCompleted) query = query.eq('completed', false);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  async addAssignment(assignment: Omit<AssignmentInsert, 'user_id'>): Promise<Assignment> {
    const { data, error } = await this.supabase.from('assignments').insert({ ...assignment, user_id: this.requireUserId() }).select().single();
    if (error) throw error;
    return data;
  }

  async setAssignmentCompleted(id: string, completed: boolean): Promise<Assignment> {
    const { data, error } = await this.supabase.from('assignments').update({ completed }).eq('id', id).eq('user_id', this.requireUserId()).select().single();
    if (error) throw error;
    return data;
  }

  async deleteAssignment(id: string): Promise<void> {
    const { error } = await this.supabase.from('assignments').delete().eq('id', id).eq('user_id', this.requireUserId());
    if (error) throw error;
  }

  async getGrades(): Promise<Grade[]> {
    const { data, error } = await this.supabase.from('grades').select('*').eq('user_id', this.requireUserId()).order('received_at', { ascending: false });
    if (error) throw error;
    return data;
  }

  async addGrade(grade: Omit<GradeInsert, 'user_id'>): Promise<Grade> {
    const { data, error } = await this.supabase.from('grades').insert({ ...grade, user_id: this.requireUserId() }).select().single();
    if (error) throw error;
    return data;
  }

  async getProfiles(): Promise<Profile[]> {
    const { data, error } = await this.supabase.from('profiles').select('*').order('full_name');
    if (error) throw error;
    return data;
  }

  async getLessonsForUser(userId: string, from: Date, to: Date): Promise<Lesson[]> {
    const { data, error } = await this.supabase.from('lessons').select('*').eq('user_id', userId)
      .gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).order('starts_at');
    if (error) throw error;
    return data;
  }

  async getAssignmentsForUser(userId: string): Promise<Assignment[]> {
    const { data, error } = await this.supabase.from('assignments').select('*').eq('user_id', userId).order('due_at', { nullsFirst: false });
    if (error) throw error;
    return data;
  }

  async getGradesForUser(userId: string): Promise<Grade[]> {
    const { data, error } = await this.supabase.from('grades').select('*').eq('user_id', userId).order('received_at', { ascending: false });
    if (error) throw error;
    return data;
  }

  async adminSaveLesson(userId: string, lesson: Omit<LessonInsert, 'user_id'>, id?: string): Promise<Lesson> {
    const query = id
      ? this.supabase.from('lessons').update(lesson as LessonUpdate).eq('id', id)
      : this.supabase.from('lessons').insert({ ...lesson, user_id: userId });
    const { data, error } = await query.select().single();
    if (error) throw error;
    return data;
  }

  async adminSaveAssignment(userId: string, assignment: Omit<AssignmentInsert, 'user_id'>, id?: string): Promise<Assignment> {
    const query = id
      ? this.supabase.from('assignments').update(assignment as AssignmentUpdate).eq('id', id)
      : this.supabase.from('assignments').insert({ ...assignment, user_id: userId });
    const { data, error } = await query.select().single();
    if (error) throw error;
    return data;
  }

  async adminSaveGrade(userId: string, grade: Omit<GradeInsert, 'user_id'>, id?: string): Promise<Grade> {
    const query = id
      ? this.supabase.from('grades').update(grade as GradeUpdate).eq('id', id)
      : this.supabase.from('grades').insert({ ...grade, user_id: userId });
    const { data, error } = await query.select().single();
    if (error) throw error;
    return data;
  }

  async adminDelete(table: 'lessons' | 'assignments' | 'grades', id: string): Promise<void> {
    const { error } = await this.supabase.from(table).delete().eq('id', id);
    if (error) throw error;
  }

  private requireUserId(): string {
    const id = this.auth.user()?.id;
    if (!id) throw new Error('Пользователь не авторизован');
    return id;
  }
}
