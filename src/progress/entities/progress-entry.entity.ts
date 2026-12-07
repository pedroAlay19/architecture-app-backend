import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../auth/entities/user.entity';
import { BudgetItem } from '../../budget/entities/budget-item.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { Project } from '../../projects/entities/project.entity';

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

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimalTransformer })
  latitude: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimalTransformer })
  longitude: number | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
