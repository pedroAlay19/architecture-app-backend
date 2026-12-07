import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "../../auth/entities/user.entity";
import { BudgetCategory } from "../../budget/entities/budget-category.entity";
import { decimalTransformer } from "../../common/transformers/decimal.transformer";

export enum ProjectStatus {
    IN_PROGRESS='in_progress',
    COMPLETED='completed'
}

@Entity('projects')
export class Project {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('text')
    name: string;

    @Column('text')
    location: string;

    @Column('text')
    client: string;

    @Column({type: 'date'})
    startDate: string;

    @Column({type: 'int'})
    durationDays: number;

    @Column({type: 'date'})
    estimatedEndDate: string;

    @Column({ type: 'decimal', precision: 14, scale: 2, transformer: decimalTransformer })
    totalBudget: number;


    @Column({ type: 'enum', enum: ProjectStatus, default: ProjectStatus.IN_PROGRESS })
    status: ProjectStatus;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    @ManyToOne(
        () => User,
        (user) => user.projects,
    )
    contractor: User;

    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    resident: User | null;

    @OneToMany(() => BudgetCategory, (category) => category.project, {
        cascade: ['insert']
    })
    categories: BudgetCategory[];
}
