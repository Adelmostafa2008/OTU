using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class assigntolessonshii : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "LessonId",
                table: "assignments",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_assignments_LessonId",
                table: "assignments",
                column: "LessonId");

            migrationBuilder.AddForeignKey(
                name: "FK_assignments_lessons_LessonId",
                table: "assignments",
                column: "LessonId",
                principalTable: "lessons",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_assignments_lessons_LessonId",
                table: "assignments");

            migrationBuilder.DropIndex(
                name: "IX_assignments_LessonId",
                table: "assignments");

            migrationBuilder.DropColumn(
                name: "LessonId",
                table: "assignments");
        }
    }
}
