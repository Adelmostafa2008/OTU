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
    public class AssignmentRepo : GenericRepo<Assignments>, IAssignmentRepo
    {
        public AssignmentRepo(AppDb _db) : base(_db)
        {
            
        }

        public async Task<IQueryable<Assignments>> GetAllAssignments(UploadSort ?sort , bool IsCard , int pageNum)
        {
            var assignments = _db.assignments.AsQueryable();

            if(sort != null)
            {
                

             if (!string.IsNullOrEmpty(sort.Division))
            {
                assignments = assignments.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort.Faculty))
            {
                assignments = assignments.Where(x => x.Faculty == sort.Faculty);
            }if (sort.Year != null)
            {
                assignments = assignments.Where(x => x.Year == sort.Year);
            }
            }

            return assignments;
        }

        public async Task<Assignments> GetAssignment(UploadSort ?sort, int id)
        {
            var assignment =  _db.assignments.Include(x => x.Uploader).Include(x => x.filesdetails).Include(x => x.lesson).ThenInclude(x => x!.Uploader).AsQueryable();
            if(sort != null)
            {
                
             if (!string.IsNullOrEmpty(sort?.Division))
            {
                assignment = assignment.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort?.Faculty))
            {
                assignment = assignment.Where(x => x.Faculty == sort.Faculty);
            }if ( sort?.Year != null)
            {
                assignment = assignment.Where(x => x.Year == sort.Year);
            }
            }

            return await assignment.FirstOrDefaultAsync(x => x.Id == id);
        }

        public async Task<Assignments> GetAssignmentWithLesson(int id)
        {
            return await _db.assignments.Include(x => x.lesson).FirstOrDefaultAsync(x => x.Id == id);
        }
    }
}