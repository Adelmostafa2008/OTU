using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using backend.data;
using backend.DTOs;
using backend.Models;
using backend.Repos.interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Repos
{
    public class LessonRepo : GenericRepo<Lessons>, ILessonRepo
    {
        public LessonRepo(AppDb _db) : base(_db)
        {
        }

        public async Task<IQueryable<Lessons>> GetAllLessons(UploadSort sort, int pageNum , string role)
        {
            var items = _db.lessons.Include(x => x.filesdetails).AsQueryable();

            if(role == "student")
            {
                

            if (!string.IsNullOrEmpty(sort.Division))
            {
                items = items.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort.Faculty))
            {
                items = items.Where(x => x.Faculty == sort.Faculty);
            }if (sort.Year != null)
            {
                items = items.Where(x => x.Year == sort.Year);
            }
            } 

            // if (!string.IsNullOrWhiteSpace(search.title))
            // {
            //     items = items.Where(c=> c.Title.Contains(search.title));
            // }
            // if (!string.IsNullOrWhiteSpace(sort.semester))
            // {
            //     items = items.Where(x => x.semester == sort.semester);
            // }
            // if (!string.IsNullOrWhiteSpace(sort.Subject))
            // {
            //     items = items.Where(x => x.Subject == sort.Subject);
            // }
            // if(sort.UploadDate > new DateTime(2001 / 9 / 11))
            // {
            //     items = items.Where(x => x.UploadDate >= sort.UploadDate && x.UploadDate < sort.UploadDate.AddMonths(1));
            // }

            return items;
        }

        public async Task<IQueryable<Lessons>> GetLessonsForAssignments(UploadSort sort , int pageNum , string role , string userid)
        {
             var lessons = _db.lessons.AsQueryable();
            
            if(role != "admin")
            {
            if (!string.IsNullOrEmpty(sort.Division))
            {
                lessons = lessons.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort.Faculty))
            {
                lessons = lessons.Where(x => x.Faculty == sort.Faculty);
            }
            if (sort.Year != null)
            {
                lessons = lessons.Where(x => x.Year == sort.Year);
            }
            }
            if (!string.IsNullOrWhiteSpace(sort.Subject))
            {
                lessons = lessons.Where(x => x.Subject == sort.Subject);
            }

            if(role != "admin")
            {
                lessons = lessons.Where(x => x.UploaderId == userid);
            }

            

            return lessons;
        }

        public async Task<Lessons> GetLessonWithFilesAndAssignmentsById(int? id)
        {
            var lesson = await _db.lessons.Include(x => x.filesdetails).Include(x => x.assignments).FirstOrDefaultAsync(x => x.Id == id);
            return lesson;
        }

        public async Task<IQueryable<Lessons>> GetNewestLessonsUploaded(UploadSort sort)
        {
            var lessons = _db.lessons.Include(x => x.filesdetails).AsQueryable();

            if (!string.IsNullOrEmpty(sort.Division))
            {
                lessons = lessons.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort.Faculty))
            {
                lessons = lessons.Where(x => x.Faculty == sort.Faculty);
            }
            if (sort.Year != null)
            {
                lessons = lessons.Where(x => x.Year == sort.Year);
            }
            if (!string.IsNullOrEmpty(sort.Subject))
            {
                lessons = lessons.Where(x => x.Subject == sort.Subject);
            }

            return lessons.OrderByDescending(x => x.UploadDate);
        }

        public async Task<IList<string>> GetSubjectsBasedOnSort(UploadSort sort , string role)
        {
            var subs = _db.lessons.AsQueryable();
            if(role == "student")
            {
                
            if (!string.IsNullOrEmpty(sort.Division))
            {
                subs = subs.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort.Faculty))
            {
                subs = subs.Where(x => x.Faculty == sort.Faculty);
            }
            if (sort.Year != null)
            {
                subs = subs.Where(x => x.Year == sort.Year);
            }
            }

            var res = await subs.Select(x => x.Subject).Distinct().ToListAsync();

            return res;
        }
    }
}