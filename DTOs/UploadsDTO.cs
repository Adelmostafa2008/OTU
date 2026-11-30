using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Threading.Tasks;
using backend.Service;

namespace backend.DTOs
{
    public class GeneralUploadDTO
    {
        public string   Faculty               {get;set;}
        public string   Division              {get;set;}
        public string   Subject               {get;set;}
        public int      Year                  {get;set;}
        public string   semester              {get;set;}
    [MaxLength(405)]            
        public string   ?Notes               {get;set;}
    [MaxLength(105)]
        public string   Title                 {   get;set;}
        public string   ?userid             {get;set;} 
        public string   ?UploadLink         {get;set;}
        public string   ?UploadText         {get;set;}
     public IList<files>?docs               {   get;set;}
         public string   ?Type               {get;set;}
        public string   ? UploadContentType {get;set;}
    }
    public class UploadAndEditDTO : GeneralUploadDTO
    {
       
        
    }

    public class QuizUploadDTO : GeneralUploadDTO
    {
        public DateTime QuizDate {get;set;} 
    }

    public class QuizEditDTO : QuizUploadDTO {}


    public class OnlineMeetUploadDTO : GeneralUploadDTO
    {
         public DateTime OnlineMeetingDate {get;set;} 
    }

    public class OnlineMeetEditDTO : OnlineMeetUploadDTO {}

    public class AssignmentUpload : GeneralUploadDTO
    {
        public DateTime deadline {get;set;}
        public int  ?lessonid {get;set;}
    }
    public class AssignmentEdit : AssignmentUpload{}

    public class UploadSearch
    {
        public string ?title {get;set;}
    }

    public class UploadSort
    {
        public string? Faculty {get;set;}
        public string? Division {get;set;}
        public string? Subject {get;set;}
        public int? Year {get;set;}
        public string? semester {get;set;}
        public DateTime UploadDate {get;set;}  = new DateTime(2001/9/11);
    }
}

