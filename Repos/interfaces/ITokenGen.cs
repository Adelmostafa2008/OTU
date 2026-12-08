using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using backend.Models;

namespace backend.Repos.interfaces
{
    public interface ITokenGen
    {
        public string CreateToken(User user , string role);
    }
}