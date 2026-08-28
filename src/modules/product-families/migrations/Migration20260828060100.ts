import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20260828060100 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'create table if not exists "product_range" ("id" text not null, "handle" text not null, "title" text not null, "status" text check ("status" in (\'draft\', \'active\')) not null default \'draft\', "source" text check ("source" in (\'import\', \'manual\')) not null default \'manual\', "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_range_pkey" primary key ("id"));',
    )
    this.addSql(
      'create unique index if not exists "IDX_hpf_product_range_handle" on "product_range" ("handle") where "deleted_at" is null;',
    )
    this.addSql(
      'create index if not exists "IDX_hpf_product_range_status" on "product_range" ("status") where "deleted_at" is null;',
    )
    this.addSql(
      'create index if not exists "IDX_hpf_product_range_deleted_at" on "product_range" ("deleted_at") where "deleted_at" is null;',
    )
    this.addSql(
      'create table if not exists "range_member" ("id" text not null, "range_id" text not null, "product_id" text not null, "position" integer not null default 0, "label" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "range_member_pkey" primary key ("id"));',
    )
    this.addSql(
      'create unique index if not exists "IDX_hpf_range_member_product" on "range_member" ("product_id") where "deleted_at" is null;',
    )
    this.addSql(
      'create index if not exists "IDX_hpf_range_member_range" on "range_member" ("range_id") where "deleted_at" is null;',
    )
    this.addSql(
      'create index if not exists "IDX_hpf_range_member_deleted_at" on "range_member" ("deleted_at") where "deleted_at" is null;',
    )
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists "range_member" cascade;')
    this.addSql('drop table if exists "product_range" cascade;')
  }
}
