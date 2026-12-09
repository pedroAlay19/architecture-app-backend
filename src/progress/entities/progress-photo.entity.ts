import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { ProgressEntry } from './progress-entry.entity';

@Entity('progress_photos')
export class ProgressPhoto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ProgressEntry, (entry) => entry.photos, { onDelete: 'CASCADE' })
  progressEntry: ProgressEntry;

  // Solo el nombre del archivo: la carpeta sale de PHOTOS_DIR y la URL se arma al responder.
  @Column({ type: 'text' })
  fileName: string;

  @Column({ type: 'text' })
  mimeType: string;

  @Column({ type: 'int' })
  size: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
