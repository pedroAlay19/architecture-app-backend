import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../auth/entities/user.entity';
import { BudgetItem } from '../../budget/entities/budget-item.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { Project } from '../../projects/entities/project.entity';
import { ProgressPhoto } from './progress-photo.entity';

@Entity('progress_entries')
export class ProgressEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Project, { onDelete: 'CASCADE' })
  project: Project;

  @ManyToOne(() => BudgetItem, { onDelete: 'RESTRICT' })
  budgetItem: BudgetItem;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  recordedBy: User;

  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimalTransformer })
  quantity: number;

  @Column({ type: 'timestamptz' })
  recordedAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, transformer: decimalTransformer })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, transformer: decimalTransformer })
  longitude: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => ProgressPhoto, (photo) => photo.progressEntry)
  photos: ProgressPhoto[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
