using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using backend.DTOs;
using backend.Models;

namespace backend.Repos.interfaces
{
    public interface ILessonRepo : IGenericRepo<Lessons>
    {
        Task<IQueryable<Lessons>> GetAllLessons(UploadSort sort , int pageNum , string role);
        Task<IQueryable<Lessons>> GetNewestLessonsUploaded(UploadSort sort );
        Task<Lessons> GetLessonWithFilesAndAssignmentsById(int? id);
        Task<IList<string>> GetSubjectsBasedOnSort(UploadSort sort , string role);
        Task<IQueryable<Lessons>> GetLessonsForAssignments(UploadSort sort , int pagenum , string role , string userid);
    }
}