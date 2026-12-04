import { CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../users/user.entity.js';

/** An Explore playlist the user added to their library. The composite key makes saving idempotent. */
@Entity('saved_playlists')
@Index('IDX_saved_playlists_user_saved_at', ['userId', 'savedAt'])
export class SavedPlaylist {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId: string;

  /** An `EditorialSlug`; rows for retired slugs are ignored on read. */
  @PrimaryColumn({ type: 'varchar', length: 60 })
  slug: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @CreateDateColumn({ name: 'saved_at', type: 'timestamptz' })
  savedAt: Date;
}
