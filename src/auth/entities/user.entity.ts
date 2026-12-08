import { BeforeInsert, BeforeUpdate, Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Project } from "../../projects/entities/project.entity";

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('text', {
        unique: true
    })
    email: string;

    @Column('text', {select: false})
    password: string;

    @Column('text')
    fullName: string;

    @Column('bool', {
        default: true
    })
    isActive: boolean;

    @Column('text', {
        array: true,
        default: ['architect']
    })
    roles: string[];

    @OneToMany(
        () => Project,
        (project) => project.contractor,
        {onDelete: 'CASCADE'}
    )
    projects: Project[];

    // Arquitecto que dio de alta al residente; null en cuentas creadas por registro.
    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    createdBy: User | null;

    @BeforeInsert()
    checkFieldsBeforeInsert() {
        this.email = this.email.toLowerCase().trim();
    }

    @BeforeUpdate()
    checkFieldsBeforeUpdate() {
        this.checkFieldsBeforeInsert();
    }

}
