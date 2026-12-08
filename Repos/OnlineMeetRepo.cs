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
    public class OnlineMeetRepo : GenericRepo<OnlineMeetings>, IOnlineMeetRepo
    {
        public OnlineMeetRepo(AppDb _db) : base(_db)
        {
        }

        public async Task<IQueryable<OnlineMeetings>> GetAllMeetsWithStudentSort(UploadSort ?sort)
        {
            var meets = _db.onlineMeetings.AsQueryable();

            if(sort != null)
            {
                

            if (!string.IsNullOrEmpty(sort.Division))
            {
                meets = meets.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort.Faculty))
            {
                meets = meets.Where(x => x.Faculty == sort.Faculty);
            }if (sort.Year != null)
            {
                meets = meets.Where(x => x.Year == sort.Year);
            }

            }
            return meets;
        }

        public async Task<OnlineMeetings> GetSingleOnlineMeeting(UploadSort sort , int meet_id)
        {
            var meet = _db.onlineMeetings.AsQueryable();

            if (!string.IsNullOrEmpty(sort.Division))
            {
                meet = meet.Where(x => x.Division == sort.Division);
            }
            if (!string.IsNullOrEmpty(sort.Faculty))
            {
                meet = meet.Where(x => x.Faculty == sort.Faculty);
            }if (sort.Year != null)
            {
                meet = meet.Where(x => x.Year == sort.Year);
            }

            return await meet.FirstOrDefaultAsync(x => x.Id == meet_id);
        }
    }
}