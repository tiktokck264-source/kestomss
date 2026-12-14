import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiaryService } from '../core/diary/diary.service';
import { Assignment, Grade, Lesson, Profile } from '../core/supabase/database.types';

type AdminTab = 'schedule' | 'assignments' | 'grades';

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-page.component.html',
  styleUrl: './admin-page.component.css',
})
export class AdminPageComponent {
  private readonly diary = inject(DiaryService);
  readonly students = signal<Profile[]>([]);
  readonly lessons = signal<Lesson[]>([]);
  readonly assignments = signal<Assignment[]>([]);
  readonly grades = signal<Grade[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly tab = signal<AdminTab>('schedule');
  selectedUserId = '';
  editingId = '';

  lesson = { subject: '', teacher: '', room: '', starts_at: '', ends_at: '', color: '#6c63ff' };
  assignment = { subject: '', title: '', description: '', due_at: '', completed: false };
  grade = { subject: '', value: 5, work_type: '', received_at: this.dateInput(new Date()) };

  constructor() { void this.loadStudents(); }

  async loadStudents(): Promise<void> {
    this.loading.set(true);
    try {
      const profiles = await this.diary.getProfiles();
      this.students.set(profiles.filter(profile => profile.role === 'student'));
      if (!this.selectedUserId && this.students().length) {
        this.selectedUserId = this.students()[0].id;
        await this.loadStudentData();
      }
    } catch (error) { this.setError(error); } finally { this.loading.set(false); }
  }

  async loadStudentData(): Promise<void> {
    if (!this.selectedUserId) return;
    this.loading.set(true);
    this.error.set('');
    const from = new Date(); from.setMonth(from.getMonth() - 3);
    const to = new Date(); to.setFullYear(to.getFullYear() + 1);
    try {
      const [lessons, assignments, grades] = await Promise.all([
        this.diary.getLessonsForUser(this.selectedUserId, from, to),
        this.diary.getAssignmentsForUser(this.selectedUserId),
        this.diary.getGradesForUser(this.selectedUserId),
      ]);
      this.lessons.set(lessons); this.assignments.set(assignments); this.grades.set(grades);
      this.cancelEdit();
    } catch (error) { this.setError(error); } finally { this.loading.set(false); }
  }

  async saveLesson(): Promise<void> {
    await this.performSave(async () => this.diary.adminSaveLesson(this.selectedUserId, {
      subject: this.lesson.subject, teacher: this.lesson.teacher || null, room: this.lesson.room || null,
      starts_at: new Date(this.lesson.starts_at).toISOString(), ends_at: this.lesson.ends_at ? new Date(this.lesson.ends_at).toISOString() : null,
      color: this.lesson.color || null,
    }, this.editingId || undefined));
  }

  async saveAssignment(): Promise<void> {
    await this.performSave(async () => this.diary.adminSaveAssignment(this.selectedUserId, {
      subject: this.assignment.subject, title: this.assignment.title, description: this.assignment.description || null,
      due_at: this.assignment.due_at ? new Date(this.assignment.due_at).toISOString() : null, completed: this.assignment.completed,
    }, this.editingId || undefined));
  }

  async saveGrade(): Promise<void> {
    await this.performSave(async () => this.diary.adminSaveGrade(this.selectedUserId, {
      subject: this.grade.subject, value: Number(this.grade.value), work_type: this.grade.work_type || null,
      received_at: this.grade.received_at,
    }, this.editingId || undefined));
  }

  editLesson(item: Lesson): void {
    this.tab.set('schedule'); this.editingId = item.id;
    this.lesson = { subject: item.subject, teacher: item.teacher ?? '', room: item.room ?? '', starts_at: this.dateTimeInput(item.starts_at), ends_at: item.ends_at ? this.dateTimeInput(item.ends_at) : '', color: item.color ?? '#6c63ff' };
  }
  editAssignment(item: Assignment): void {
    this.tab.set('assignments'); this.editingId = item.id;
    this.assignment = { subject: item.subject, title: item.title, description: item.description ?? '', due_at: item.due_at ? this.dateTimeInput(item.due_at) : '', completed: item.completed };
  }
  editGrade(item: Grade): void {
    this.tab.set('grades'); this.editingId = item.id;
    this.grade = { subject: item.subject, value: Number(item.value), work_type: item.work_type ?? '', received_at: item.received_at };
  }

  async remove(table: 'lessons' | 'assignments' | 'grades', id: string): Promise<void> {
    if (!confirm('Удалить эту запись?')) return;
    try { await this.diary.adminDelete(table, id); await this.loadStudentData(); } catch (error) { this.setError(error); }
  }

  cancelEdit(): void {
    this.editingId = '';
    this.lesson = { subject: '', teacher: '', room: '', starts_at: '', ends_at: '', color: '#6c63ff' };
    this.assignment = { subject: '', title: '', description: '', due_at: '', completed: false };
    this.grade = { subject: '', value: 5, work_type: '', received_at: this.dateInput(new Date()) };
  }
  formatDate(value: string): string { return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: value.includes('T') ? 'short' : undefined }).format(new Date(value)); }
  private async performSave(action: () => Promise<unknown>): Promise<void> {
    if (!this.selectedUserId) return;
    this.saving.set(true); this.error.set('');
    try { await action(); await this.loadStudentData(); } catch (error) { this.setError(error); } finally { this.saving.set(false); }
  }
  private dateTimeInput(value: string): string { const date = new Date(value); const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000); return local.toISOString().slice(0, 16); }
  private dateInput(date: Date): string { return date.toISOString().slice(0, 10); }
  private setError(error: unknown): void { this.error.set(error instanceof Error ? error.message : 'Не удалось выполнить операцию'); }
}
