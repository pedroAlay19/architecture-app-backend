import { Column, CreateDateColumn, DeleteDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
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

    // Se actualiza sola en cada cambio (también al borrar): es el cursor del sync incremental.
    @UpdateDateColumn()
    updatedAt: Date;

    // Borrado lógico: con valor, el proyecto deja de aparecer en las consultas normales.
    @DeleteDateColumn()
    deletedAt: Date | null;

    @ManyToOne(
        () => User,
        (user) => user.projects,
    )
    contractor: User;

    @OneToMany(() => BudgetCategory, (category) => category.project, {
        cascade: ['insert']
    })
    categories: BudgetCategory[];
}
