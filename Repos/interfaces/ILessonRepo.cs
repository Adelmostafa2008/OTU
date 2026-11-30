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
        Task<IList<Lessons>> GetAllLessons(UploadSearch search , UploadSort sort , int pageNum);
        Task<IList<Lessons>> GetNewestLessonsUploaded(UploadSort sort );
        Task<Lessons> GetLessonWithFilesAndAssignmentsById(int? id);
        Task<IList<string>> GetSubjectsBasedOnSort(UploadSort sort , string role);
        Task<IList<Lessons>> GetLessonsForAssignments(UploadSort sort , int pagenum , string role , string userid);
    }
}