using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Amazon.S3.Model;
using backend.DTOs;
using backend.Models;
using backend.Repos.interfaces;
using backend.Service;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize (Roles = "admin,instructor,student")]
    public class StudentController(ILessonRepo lesson , UserManager<User> manager , StudentService student_service 
                                  , IOnlineMeetRepo meet , AssignmentService assignment_service , OnlineMeetService meet_service , IQuizzesRepo quiz , QuizService quiz_service) : ControllerBase
    {
        #region Dependancies
        private readonly ILessonRepo _lesson = lesson; 
        private readonly UserManager<User> _manager = manager; 
        private readonly StudentService _student_service = student_service; 
        private readonly IOnlineMeetRepo _meet = meet;
        private readonly OnlineMeetService _meet_service = meet_service;
        private readonly IQuizzesRepo _quiz = quiz;
        private readonly QuizService _quiz_service = quiz_service;
        private readonly AssignmentService _assignment_service = assignment_service;
        #endregion

        #region Lessons
        [HttpGet("alllesson/{userid}")]
        public async Task<IActionResult> getAllUploads([FromRoute] string userid , [FromQuery] int pagenum , [FromQuery] string subject)
        {
             if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var role = User.FindFirst("Role")?.Value;

            if(role == null) return Unauthorized("Invalid Token.");

            var res = await _student_service.GetAllLessonsSortedBySubjectAsync(userid , subject , pagenum , role);

            if(res.flag == false) return BadRequest(res.msg);

            return Ok(res);
        }

        [HttpGet ("lesson/{id}")]
        public async Task<IActionResult> getUploadById([FromRoute] int id , [FromQuery] string userid)
        {
            if(!ModelState .IsValid) return BadRequest(ModelState);

            var result = await _student_service.GetLessonByID(id , userid);

            if(result.title == "err") return BadRequest(result.notes);

            return Ok(result);
        }

        [HttpGet ("lessoneditget/{id}")]
        public async Task<IActionResult> edit_getUploadById([FromRoute] int id , [FromQuery] string userid)
        {
            if(!ModelState .IsValid) return BadRequest(ModelState);

            var result = await _student_service.GetLessonByID_Edit(id , userid);

            if(result.title == "err") return BadRequest(result.notes);

            return Ok(result);
        }

        [HttpGet("getlatest/{userid}")]
        public async Task<IActionResult> getNewestUploads([FromRoute] string userid , [FromQuery] string ?subject = null)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var res = await _student_service.GetNewestUploads(userid , subject);

            if(!res[0].flag) return BadRequest(res[0].msg);
            
            return Ok(res);
        }

        [HttpGet("lessonforassignment/{userid}")]
        public async Task<IActionResult> GetLessonsForAssignment([FromRoute] string userid , [FromQuery] string subject , [FromQuery] int year , [FromQuery] string division , [FromQuery] string faculty , [FromQuery] int pagenum)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            UploadSort sort = new UploadSort
            {
                Division = division,
                Faculty = faculty,
                Subject = subject,
                Year = year
            };
            var role = User.FindFirst("Role")?.Value;

            if(role == null) return Unauthorized("Invalid Token");

            var res = await _student_service.GetLessonsFromAssignmentCreationAndEdit(userid,role , sort , pagenum);

            if(!res.flag) return BadRequest(res.msg);

            return Ok(res);
        }

        #endregion

        #region Online_Meetings

        [HttpGet("meeting/{userid}")]
        public async Task<IActionResult> GetAllMeetings([FromRoute] string userid , [FromQuery] bool card , [FromQuery] int pagenum)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);
            
            var role = User.FindFirst("Role")?.Value;

            if(role == null) return Unauthorized("Invalid Token.");

            var response = await _meet_service.GetAllMeetings(userid , role , card , pagenum);

            if(!response.flag) return BadRequest(response.msg);

            return Ok(response);
        }
        [HttpGet("meeting/single/{meet_id}")]
        public async Task<IActionResult> getSingleOnlineMeetingData([FromRoute] int meet_id , [FromQuery] string user_id)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var data = await _meet_service.HandelSingleOnlineMeetingFetch(user_id , meet_id);

            if(data == null) return NotFound("No meeting with such Id");

            return Ok(data);
        }
        #endregion
        
        #region Quizzes

        [HttpGet("quiz/{userid}")]
        public async Task<IActionResult> getAllQuizzes([FromRoute] string userid , [FromQuery] bool card , [FromQuery] int pagenum) 
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);
            
            var role = User.FindFirst("Role")?.Value;

            if(role == null) return Unauthorized("Invalid Token.");

            var response = await _quiz_service.GetAllQuizzes(userid , role , card , pagenum);

            if(!response.flag) return BadRequest(response.msg);

            return Ok(response);
        }
        [HttpGet("quiz/single/{quiz_id}")]
        public async Task<IActionResult> getSingleQuizData([FromRoute] int quiz_id , [FromQuery] string user_id)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var res = await _quiz_service.HandelSingleQuizFetch(user_id , quiz_id);

            if(res.flag == false) return BadRequest(res.msg);

            return Ok(res);
        }

        [HttpGet("quiz/single/edit/{quiz_id}")]
        public async Task<IActionResult> getSingleQuizData_Edit([FromRoute] int quiz_id , [FromQuery] string user_id)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var res = await _quiz_service.GetQuizDetailsForEdit(quiz_id , user_id);

            if(res.flag == false) return BadRequest(res.msg);

            return Ok(res);
        }
        #endregion

        #region Others... 

        [HttpPost("congrats")]
        public async Task<IActionResult> WeGrowAYear([FromBody] string userid)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var user = await _manager.FindByIdAsync(userid);

            if(user == null) return NotFound();

            if(user.Year >= 4)
            {
                return Ok(new
                {
                   goodbye = true,
                   message = "it was an honor serving you , Technologist of the Future ;D" 
                });
            }

            user.Year += 1;
            await _lesson.Save();

            return Ok(new
            {
                newyear = user.Year
            });
        } 

        [HttpPost ("phone/{id}")]
        public async Task<IActionResult> editPhoneNum([FromBody] string phone ,[FromRoute] string id)
        {

            if(!ModelState.IsValid) return BadRequest(ModelState);

            var user = await _manager.FindByIdAsync(id);

            if(user == null) return NotFound("No user with such id.");

            user.PhoneNumber = phone;

            await _lesson.Save();

            return Ok(new {phone = phone});
        }

        [HttpPost("newpass")]
        public async Task<IActionResult> changePassword([FromBody] ChangePasswordDTO obj)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var response = await _student_service.changePassword(obj.userid , obj.oldpassword , obj.newpassword);

            if(!response.flag) return BadRequest(response.msg);

            return Ok(response.msg);
        }

        [HttpGet("subjects/{userid}")]
        public async Task<IActionResult> GetSubjects([FromRoute] string userid)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var res = await _student_service.GetSubjects(userid);

            if(!res.flag) return BadRequest(res.msg);

            return Ok(res.subjects);
        }

        #endregion
        
        #region Assignments
        [HttpGet("assignment/all/{userid}")]
        public async Task<IActionResult> GetAllAssignments([FromRoute] string userid , [FromQuery] bool card , [FromQuery] int pagenum)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var role = User.FindFirst("Role")?.Value;

            if(role == null) return Unauthorized("Invalid Token.");

            var response = await _assignment_service.GetAllAssignments(userid ,role,  card , pagenum);

            if(response.flag == false) return BadRequest(response.msg);

            return Ok(response);
        }

        [HttpGet("assignment/edit/{userid}")]
        public async Task<IActionResult> GetAssignmentDetails_Edit([FromRoute] string userid , [FromQuery] int assignmentId)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var assignment = await _assignment_service.GetAssignment_Edit(userid , assignmentId);

            if(assignment.flag == false) return BadRequest(assignment.msg);

            return Ok(assignment); 
        }

        [HttpGet("assignment/{userid}")]
        public async Task<IActionResult> GetAssignmentDetails([FromRoute] string userid , [FromQuery] int assignmentId)
        {
            if(!ModelState.IsValid) return BadRequest(ModelState);

            var assignment = await _assignment_service.GetAssignment(userid , assignmentId);

            if(assignment.flag == false) return BadRequest(assignment.msg);

            return Ok(assignment); 
        }

        
        #endregion
    }
}
